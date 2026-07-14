# Budget-laptop readiness demo

This bounded demonstration uses Python's standard library and a local Ollama model to turn one approved JSON file into a short readiness report. It does not browse, upload files, send messages, or access unrelated folders.

## Run it

1. Install Ollama and pull `qwen3.5:0.8b`.
2. Start Ollama locally.
3. From this directory, run:

   ```powershell
   python .\readiness_agent.py
   ```

The script writes `sample-output.md` and `run-metrics.json`. The checked-in `sample-output.md` is deliberately preserved as the raw model output: it contains a misleading statement about the AMD driver. `human-reviewed-output.md` contains the corrected report that passed the approval gate.

The metrics files record the observed runs used in the public case study. Results vary by hardware, software version, background load, model settings, and input. Review every output before using it.
