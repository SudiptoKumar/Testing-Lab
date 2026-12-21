# Own PC candidate · NOT VERIFIED

The previous custom Android container, Caddy and browser bridge experiment has
been retired in this tree. The two compatibility entry points run only the
reviewed Own PC scripts from this full checkout. Do not mix old and new folders.
No legacy install is adopted or removed. The old prototype must be reviewed
separately before migrating its data.

From the extracted root, use a normal terminal on a dedicated computer.
These commands require a trusted archive. The hosted page authenticates its
installer using a SHA-256 embedded in each copied line.

| System | Start or resume | Status | Stop | Remove |
| --- | --- | --- | --- | --- |
| Linux or Apple silicon | `bash easy-setup/install.sh` | `bash easy-setup/install.sh status` | `bash easy-setup/install.sh stop` | `bash easy-setup/install.sh uninstall` |
| Windows x64 PowerShell | `.\easy-setup\install.ps1` | `.\easy-setup\install.ps1 status` | `.\easy-setup\install.ps1 stop` | `.\easy-setup\install.ps1 uninstall` |

Windows creates a Linux VM. Several GB, a restart, and 15–30 minutes or more
may be needed. Obey local execution policy. Never turn off security checks.
After a restart use the same start command.

Read [LAB-RELEASE.md](../LAB-RELEASE.md) for security, data removal limits,
proof, release and rollback. Powered by Holtdroid (Apache-2.0).
