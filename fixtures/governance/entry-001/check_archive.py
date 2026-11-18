"""Check the November 9 governance bundle, using the Python standard library."""
import base64
import hashlib
import json
from pathlib import Path
import sys
from zipfile import ZipFile

BUNDLE_SHA = "f4bcc63566ec86fa4ae61849da99d8d7bddc5eafe0aede3fb7aa227a3a5b7474"
PRIOR_HEAD = "2ae4ddb5eb681d73dfff4b0abd5e2345902096f0205d98e508d709d31b071780"

def digest(data):
    return hashlib.sha256(data).hexdigest()

def require(condition, message):
    if not condition:
        raise ValueError(message)

def check_rank(r, record, rank, ref_inputs, ref_outputs):
    require(r["execution"]["rank"] == rank, "Wrong rank")
    expected_runner = ("338d4c3035e6c87080f05dc10836c882f46126c6a279faf88350c441a06f8bc3" if record["seq"] < 18
                       else "8212fa8828089a38a67752fefdd2024f2a140f9904dc4a2a728be62bf1deef1d")
    require(r["execution"]["runner_sha256"] == expected_runner, "Runner drift")
    require(r["base_native_profile_sha256"] == record["native_profile_sha256"], "Profile drift")
    require(r["model_revision"] == record["model_revision"], "Model drift")
    require(r["input_token_ids"] == ref_inputs and r["output_token_ids"] == ref_outputs, "Token mismatch")
    require(r["output_token_ids_sha256"] == digest(json.dumps(ref_outputs).encode()), "Token digest mismatch")

def verify(path, tokenizer=None):
    require(digest(path.read_bytes()) == BUNDLE_SHA, "Unexpected archive digest")
    with ZipFile(path) as archive:
        files = archive.read("SHA256SUMS").decode().splitlines()
        for row in files:
            target, name = row.split(maxsplit=1)
            require(digest(archive.read(name)) == target, name)
        records = [json.loads(line) for line in archive.read("log-entries.jsonl").splitlines()]
        require([row["seq"] for row in records] == list(range(14, 25)), "Sequence gap")
        previous = PRIOR_HEAD
        for record in records:
            seq = record["seq"]
            require(record["prev_entry_sha256"] == previous, f"Parent hash at {seq}")
            body = {k:v for k,v in record.items() if k != "entry_sha256"}
            previous = digest(json.dumps(body, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode())
            require(previous == record["entry_sha256"], f"Record checksum at {seq}")
            inputs = outputs = None
            machine_ids, devices = set(), set()
            for role in ("primary", "replay"):
                machine = None
                for rank in range(4):
                    r = json.loads(archive.read(f"receipts/entry-{seq}/{role}-rank{rank}.json"))
                    host = r["execution"]["host"]
                    require(r["execution"]["rank"] == rank, "Wrong rank")
                    if rank == 0:
                        machine = host["machine_id"]
                        machine_ids.add(machine)
                        devices.update(host["gpu_uuids"])
                    require(machine == host["machine_id"], "Physical host changed")
                    require(r["question"] == record["question"], "Question mismatch")
                    require(r["content"] == record["answer"], "Answer mismatch")
                    raw = base64.b64decode(r["raw_output_base64"], validate=True)
                    require(digest(raw) == r["raw_sha256"] == record["raw_output_sha256"], "Output digest mismatch")
                    require(r["rendered_prompt_sha256"] == record["rendered_prompt_sha256"], "Prompt digest mismatch")
                    if inputs is None:
                        inputs, outputs = r["input_token_ids"], r["output_token_ids"]
                    check_rank(r, record, rank, inputs, outputs)
            if tokenizer is not None:
                prompt = ("<｜begin▁of▁sentence｜><｜System｜>Reasoning Effort: 75 (range 1-100, the higher "
                          "the value, the more thorough the reasoning)\n\nYou are a helpful assistant.<｜User｜>"
                          + record["question"] + "<｜Assistant｜><think>")
                require(tokenizer.encode(prompt, add_special_tokens=False).ids == inputs, "Rendered input differs")
                require(tokenizer.decode(outputs, skip_special_tokens=False).encode() == raw, "Decoded bytes differ")
            require(len(machine_ids) == 2 and len(devices) == 8, "Host or GPU overlap")
    return len(files), len(records), previous

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, default=Path(__file__).with_name("evidence.zip"), nargs="?")
    parser.add_argument("--tokenizer", type=Path, help="Optionally verify every token with the pinned tokenizer")
    args = parser.parse_args()
    tokenizer = None
    if args.tokenizer:
        from tokenizers import Tokenizer
        require(digest(args.tokenizer.read_bytes()) == "c90dfa01249db1be4245780a052ede752e1361c612ac6d08e2bdada7d599476b", "Tokenizer drift")
        tokenizer = Tokenizer.from_file(str(args.tokenizer))
    files, runs, head = verify(args.archive, tokenizer)
    print(f"PASS · {files} manifest checksums · {runs} chained runs · {runs*8} rank receipts · head {head}")
