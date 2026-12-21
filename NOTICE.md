# Notice

Android Testing Lab is built on Emuly by codewarnab, used under the MIT
License. Pinned upstream commit:
`ea7273ac44818019eceb76172a4c9e2a66ed847a`
(https://github.com/codewarnab/emuly). The upstream copyright and permission
notice are kept in `LICENSE` and must stay in every copy or substantial
portion. "Emuly" name, logo and domain are not granted by that license; this
project uses its own name and mark, and credits Emuly here, in the README and
in the site footer.

Third-party software downloaded into each phone (eSpeak NG GPL-3.0-or-later,
sherpa-onnx/Piper Apache-2.0, scrcpy Apache-2.0) is listed in
`docs/third-party-notices.md`; keep those notices and source offers intact.
Android SDK / system images are under Google's SDK terms, accepted during
phone setup; the Play Store image has extra terms.

Internal `EMULY_*` environment names, the `emuly` CLI name and codespace paths
stay unchanged in phase 1 to avoid regression. They are not user-facing brand.

## Own PC and Real phone

Powered by Holtdroid (Apache-2.0). The modified Compose recipe is credited in
[the integration notice](docs/own-pc/NOTICE) with the full [Apache license](docs/own-pc/Holtdroid-LICENSE.txt).
Keep both with redistributions. The lab uses its own brand.

Paneless by Stiviemain is used under the [MIT License](docs/self-phone/Paneless-LICENSE.txt).
Keep the copyright, permission statement and [third-party notices](docs/self-phone/Paneless-THIRD-PARTY-NOTICES.md).
The macOS viewer uses Genymobile [scrcpy](https://github.com/Genymobile/scrcpy)
under [Apache 2.0](docs/self-phone/scrcpy-LICENSE.txt). These projects retain
their own names. No project endorses this integration.

Installers fetch external distributions separately. Node.js, Android tools, scrcpy
dependencies, Lima, Ubuntu, VirtualBox, Docker and image contents have their
own terms and notices. Upstream source links and release policy are in
[LAB-RELEASE.md](LAB-RELEASE.md).
