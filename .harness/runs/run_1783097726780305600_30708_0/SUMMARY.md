# Symphony Direct Run Spawn Failure

Outcome: failed

Direct execution of `US-SYM-001` failed before the Codex app-server handshake.
The default Codex adapter command let Rust resolve
`C:\Users\ngocc\AppData\Roaming\npm\codex`, the non-executable npm shim, and
returned `Access is denied. (os error 5)`.

The repo Symphony config was updated to call
`cmd /C C:\Users\ngocc\AppData\Roaming\npm\codex.cmd app-server`, after which
`harness-symphony doctor` passed with the explicit command.
