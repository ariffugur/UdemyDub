# Third-party notices

The [MIT License](LICENSE) of this project covers its own source code. The components below keep their own licenses. License information was checked against the linked sources on 2027-01-02.

## Included in this repository

### Supertonic (`vendor/supertonic/helper.js`)

- License: MIT, Copyright (c) 2025 Supertone Inc. Full text: [`vendor/supertonic/LICENSE`](vendor/supertonic/LICENSE).
- Source: [`web/helper.js`](https://github.com/supertone-oss-archive/supertonic/blob/1e9799e964ea4c0dad7cde993b65c3c813a7b373/web/helper.js) in `supertone-oss-archive/supertonic`.
- Change: one line, the `onnxruntime-web` import points to the local copy in `vendor/ort/`.

## Downloaded during installation (not in this repository)

`npm install` and `npm run setup` fetch the following files to your machine.

### Supertonic 3 voice model (`assets/onnx/`, `assets/voice_styles/`)

- License: **BigScience Open RAIL-M**, Copyright (c) 2026 Supertone Inc. `npm run setup` saves the full text to `assets/LICENSE`.
- Source: [`supertone-oss-archive/supertonic-3`](https://huggingface.co/supertone-oss-archive/supertonic-3/tree/aafc6e32416a594460b32413efc49d7fe4ce6d46), pinned revision.
- **This is not a permissive license.** Attachment A lists uses that are not allowed, and they apply to everyone who uses the model or a derivative of it. Among them: impersonating others without their consent, and disseminating generated content without clearly saying it is machine generated. Read the [full text](https://huggingface.co/supertone-oss-archive/supertonic-3/blob/aafc6e32416a594460b32413efc49d7fe4ce6d46/LICENSE) before use.
- If you redistribute the model, paragraph 4 requires you to pass on the license and its use restrictions.

### English to Turkish translation model (`assets/bergamot/`)

- License: MPL-2.0, as stated for the model files in the [`mozilla/translations` README](https://github.com/mozilla/translations#readme).
- Source: Mozilla's `translations-models` collection (the models used by Firefox), `en` to `tr`, version 1.0. The download URLs and SHA-256 checksums are in [`tools/setup.mjs`](tools/setup.mjs).

### ONNX Runtime Web 1.31.1 (`vendor/ort/`)

- License: MIT, Copyright (c) Microsoft Corporation.
- Source: [`microsoft/onnxruntime`](https://github.com/microsoft/onnxruntime/tree/v1.31.1).
- It includes third-party code listed in its [ThirdPartyNotices.txt](https://github.com/microsoft/onnxruntime/blob/v1.31.1/ThirdPartyNotices.txt).

### Bergamot translator 0.4.9 (`vendor/bergamot/`)

- License: MPL-2.0.
- Source: [`browsermt/bergamot-translator`](https://github.com/browsermt/bergamot-translator). The three worker files are copied unmodified from the `@browsermt/bergamot-translator` npm package.
- The WebAssembly binary is built from other projects as well. The main ones:

| Component | License |
|---|---|
| [Marian](https://github.com/browsermt/marian-dev) | MIT, Copyright (c) 2016 Marcin Junczys-Dowmunt, the University of Edinburgh, Adam Mickiewicz University |
| [ssplit-cpp](https://github.com/browsermt/ssplit-cpp) | Apache-2.0, Copyright 2019 University of Edinburgh. Its `nonbreaking_prefixes` data files are LGPL-2.1; this project does not download them. |
| [SentencePiece](https://github.com/browsermt/sentencepiece) | Apache-2.0 |
| [intgemm](https://github.com/kpu/intgemm) | MIT, Copyright (c) 2017-2019 University of Edinburgh, Nikolay Bogoychev, Mateusz Chudyk, Kenneth Heafield, Microsoft Corporation |

This table is not exhaustive; see the upstream repositories for the complete source and notices.

### Other npm packages

Installed into `node_modules/` as dependencies of the two packages above. `npm run setup` does not copy their files; code that upstream bundles into the ONNX Runtime files is covered by its notices above.

| Package | Version | License |
|---|---|---|
| `onnxruntime-common` | 1.31.1 | MIT |
| `flatbuffers` | 25.9.23 | Apache-2.0 |
| `long` | 5.3.2 | Apache-2.0 |
| `protobufjs` and `@protobufjs/*` | 7.6.6 | BSD-3-Clause |
| `guid-typescript` | 1.0.9 | ISC |
| `platform` | 1.3.6 | MIT |
| `@types/node` | 26.6.12 | MIT |
| `undici-types` | 8.9.0 | MIT |

## Trademarks

"Udemy" is a trademark of its owner. This project is not affiliated with, endorsed by or approved by Udemy.
