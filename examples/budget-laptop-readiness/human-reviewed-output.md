# Decision
GO_SMALL

# Why
The 0.8B model completed the bounded workflow locally. The cold workflow took 51.01 seconds and produced 7.47 output tokens per second; a later structured run finished in 28.50 seconds. The 4B CPU-only test did not finish within 200 seconds and was stopped.

# Recommended first workflow
Turn owner-approved project notes from one dedicated folder into a short prioritized action plan. Require a human to approve the plan, and never change the source notes.

# Safety boundary
Allow only the dedicated project folder. Exclude email, browser profiles, passwords, payment data, unrelated personal folders, and automatic publishing.

# Limitations
Inference remained CPU-only. Ollama reported that the installed AMD driver was too old for GPU inference; no driver update was attempted. The small model also produced a misleading statement during testing, so factual review remains mandatory.
