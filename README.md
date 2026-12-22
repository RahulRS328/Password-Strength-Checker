# Password Strength Checker

[![Password checker tests](https://github.com/RahulRS328/Password-Strength-Checker/actions/workflows/tests.yml/badge.svg)](https://github.com/RahulRS328/Password-Strength-Checker/actions/workflows/tests.yml)

A Flask app for exploring password strength, generating random passwords and checking for exposure in known breaches. Flask serves the interface. Scoring and generation run in the browser.

![Password Lab showing the strength meter and generator with sample data](dashboard.png)

## Try it locally

Use Python 3.12 and a modern browser.

```sh
git clone https://github.com/RahulRS328/Password-Strength-Checker.git
cd Password-Strength-Checker
python -m venv .venv
```

Activate the environment with `.venv\Scripts\Activate.ps1` in PowerShell or `source .venv/bin/activate` on macOS and Linux.

```sh
python -m pip install -r requirements.txt
python app.py
```

Open [localhost](http://127.0.0.1:5000/). Try a sample like `Password123!` and compare its feedback with a generated password.

## What happens to your input

- **Scoring** uses a local copy of [zxcvbn 4.4.2](https://github.com/dropbox/zxcvbn) to recognize common words, repetitions, sequences and dates. The meter shows five estimates. Inputs over 100 characters remain intact and are marked unscored.
- **Generation** uses Web Crypto random values with rejection sampling. Choose 16–64 characters and whether to include symbols. Copy writes the result to your system clipboard.
- **Exposure checks** run only on request. The browser sends the first five characters of the SHA-1 digest to the [Pwned Passwords range API](https://haveibeenpwned.com/API/v3#SearchingPwnedPasswordsByRange) with response padding. The service sees the prefix and your network address. Matching happens locally. No match only describes this dataset.
- **Clearing** masks the field and discards the displayed analysis. It does not clear your system clipboard. The app uses no credential database, login or browser storage.

## Tests

Run the Flask tests with Python and the client tests with Node.js 24.

```sh
python -m unittest discover -v
node --test
```

GitHub Actions runs both suites on pushes and pull requests. Tests cover the page and headers, common patterns, input limits, random generation settings, prefix-only requests, padding and service errors. Breach responses are mocked.

The bundled zxcvbn browser distribution is included under its [MIT license](static/vendor/LICENSE.txt).
