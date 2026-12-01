# CCE runtime recipe

The portable CCE capability is built into `runtime/.venv` from the single
top-level requirement below. The environment is generated installation output,
not source authority.

```bash
uv venv runtime/.venv --python 3.14
uv pip install --python runtime/.venv/bin/python code-context-engine==0.4.26
```

`bin/cce` sets CCE's home below this capability, so indexes and runtime state
cannot silently resolve to the host profile. Historical indexes are not copied;
they are separate derived evidence.
