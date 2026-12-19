# Secret Sharer

A secure, client-side web application for sharing confidential information using split QR codes. The application encrypts sensitive data and splits it across two QR codes, ensuring that both are required to access the information.

**[Live Demo →](https://robinweitzel.github.io/secret_sharer/)**

---

## ⚠️ Important Disclaimer

**This project was developed with the assistance of AI (Claude Code).** While the code has been tested and follows security best practices, users should thoroughly review and audit the code themselves before using it for sensitive information. This is open-source software provided as-is, and you use it at your own risk.

---

## Why This Exists

Imagine you need to leave important passwords or confidential information with family members for emergencies—like bank account access if you're unavailable or incapacitated. Simply printing passwords on paper creates a significant security risk: anyone who finds it could access your accounts.

Secret Sharer solves this problem by splitting your information across two printed pages:
- **Part 1**: The encrypted data (QR code)
- **Part 2**: The encryption key (QR code)

Both pages also show a security code. Store the two pages in different physical locations (e.g., one at home, one with family). Each page on its own is useless: the information can only be read when both pages are brought together. The security code adds protection against digital copies of the QR codes, for example in browser history, which never contain it.

## How It Works

### High-Level Process

1. **Encryption**: Enter your confidential information on the website
2. **Generation**: The app generates a security code, encrypts and compresses the data, then creates two QR codes
3. **Printing**: Print both QR codes on separate pages with the security code and clear instructions
4. **Storage**: Store each page in a different physical location
5. **Recovery**: When needed, scan both QR codes and enter the security code to decrypt and view the information

### Technical Implementation

- **Client-side only**: All encryption/decryption happens in your browser—no data is ever sent to a server
- **Split architecture**: One QR code contains the encrypted data, the other contains a base encryption key
- **Security code**: An 8-character code (with uppercase, lowercase, numbers, and symbols) is combined with the base key to derive the final encryption key
- **Temporary storage**: The first scanned half is kept in the browser's local storage for up to 10 minutes, so the second scan can open in a new tab
- **Automatic cleanup**: Stored data is cleared after successful decryption, on "Start over" and when it expires

The website is completely static with no backend, making it transparent and trustworthy.

## Security Features

- **AES-256-GCM encryption**: Industry-standard authenticated symmetric encryption
- **Split storage**: Neither QR code alone reveals anything
- **Key derivation**: The security code is stretched with PBKDF2-HMAC-SHA512 (600,000 iterations) and combined with the random key using HKDF-SHA512
- **Quantum-resistant by design**: Only symmetric cryptography is used, with the algorithms of the NSA's CNSA 2.0 suite (AES-256, SHA-512); there is no RSA or elliptic-curve cryptography to break
- **Client-side processing**: Your data never leaves your device
- **Compression**: Data is compressed before encryption to keep QR codes small
- **No traces in the address bar**: The scanned data is removed from the URL as soon as it has been read
- **Automatic cleanup**: Temporary data is cleared after use

Note that the security code is printed on both parts, so it does not protect against someone who finds one part: the
split itself does. The security code protects against someone who gets hold of both QR codes digitally, for example
from browser history.

### Technical Details (format v3)

- **QR code 1**: `.../decrypt.html#d=<data>`, **QR code 2**: `.../decrypt.html#k=<key>`, both base64url without padding
- **key**: 32 random bytes
- **data**: version byte `0x03` | 16-byte salt | 12-byte IV | AES-256-GCM ciphertext and 16-byte tag; the version byte and salt are authenticated as additional data
- **Encryption key**: `HKDF-SHA512(ikm = key, salt = PBKDF2-HMAC-SHA512(security code, salt, 600000 iterations, 64 bytes), info = "secret-sharer/v3")`
- **Plaintext**: raw DEFLATE-compressed UTF-8 text
- **Security code**: 8 random characters with at least one uppercase letter, lowercase letter, digit and symbol; look-alike characters (`0 O o 1 I l`) are not used
- **Error correction**: QR codes use level Q (25% of the code can be damaged)

These details are also printed in small type on each part, so the information can be recovered even if this website
is no longer available.

### Offline recovery page

`npm run build` also creates `secret-sharer-offline.html`: the decrypt page as one self-contained file with no external
resources, which can be downloaded from the encrypt page. It contains no secrets, so it can be kept with the documents,
for example on a USB stick, and decrypts them without an internet connection or this website. Because a phone's camera
app cannot open a local file, the offline page reads the QR codes with the device camera in the page, or from pasted
links. Opening local HTML files works best on a computer; phones often can't open them in a browser. Its Content
Security Policy allows exactly its inlined script by hash, and the build fails if the script is not inlined.

Older documents can still be decrypted:
- **Format v2** (version byte `0x02`) uses SHA-256 instead of SHA-512, with a 32-byte PBKDF2 output and `info = "secret-sharer/v2"`
- **Before format v2**: QR codes with `#data=` and `#key=`

The tests decrypt a fixed document in each format, so a change that would make existing printouts unreadable fails the
build.

## Technologies Used

### Core Stack
- **TypeScript**: Type-safe application code
- **HTML/CSS**: Structure and styling
- **Tailwind CSS**: Modern, utility-first styling
- **Vite**: Fast build tool and dev server

### Libraries
- **qrcode**: QR code generation
- **jsQR**: QR code scanning with the device camera (loaded only when used)
- **jsPDF**: PDF generation for printable documents
- **Web Crypto API**: Browser-native encryption (AES-256-GCM)
- **Compression Streams API**: Browser-native gzip compression

### Hosting
- **GitHub Pages**: Free, reliable static hosting

## Features

### Encryption Page
- User-friendly interface for entering confidential information
- Automatic security code generation
- Real-time QR code generation
- Prominent display of the security code
- Shows how much of the available QR code space your text uses
- One downloadable PDF per part, with the QR code, security code, and instructions

### Decryption Page
- Step-by-step visual progress indicator (3 steps)
- Mobile-friendly QR code scanning with the phone's camera app
- Optional scanning with the device camera directly in the page, for when a camera app opens links in a different
  browser and the two parts would otherwise not end up in the same place
- Option to paste the link from a QR code instead of scanning it
- Security code input with validation
- Clear instructions for non-technical users
- A mistyped security code can simply be corrected; "Start over" clears the scanned parts
- Copy-to-clipboard functionality, with a note about clipboard history
- "Done" button that removes the information from the screen; it is also removed when leaving the page

### Generated PDFs
- Two separate files, one per part
- Sharp vector QR codes
- Security code prominently displayed on both pages
- User instructions on each page (including security code entry)
- Space to note the location of the other document
- Professional, easy-to-follow layout
- Neutral language (doesn't assume scanner created the document)
- Recovery details describing the exact data format

## Development Setup

### Prerequisites
- Node.js 20.19+ or 22.12+ (CI uses Node 24)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/robinweitzel/secret_sharer.git
cd secret_sharer

# Install dependencies
npm install
```

### Development

```bash
# Start development server
npm run dev

# Run the tests
npm test

# Build for production
npm run build

# Preview production build
npm run preview
```

The development server will start at `http://localhost:5173` (default Vite port).

## Project Structure

```
secret_sharer/
├── src/
│   ├── pages/
│   │   ├── cameraScan.ts    # In-page camera scanning on the decryption page
│   │   ├── decrypt.ts       # Decryption page logic
│   │   ├── decryptView.ts   # Decryption page step display
│   │   ├── home.ts          # Landing page (clears expired scanned data)
│   │   ├── linkInput.ts     # Pasting a link instead of scanning
│   │   ├── scannedLink.ts   # Checking scanned or pasted links
│   │   └── encrypt.ts       # Encryption page logic
│   ├── secrets.ts           # Encrypting and decrypting secrets (format dispatch)
│   ├── crypto.ts            # AES-GCM, PBKDF2 and HKDF (formats v2 and v3)
│   ├── legacyCrypto.ts      # Decryption of documents created before format v2
│   ├── securityCode.ts      # Security code generation
│   ├── compression.ts       # Compression/decompression
│   ├── encoding.ts          # Base64 and byte helpers
│   ├── links.ts             # QR code links and reading scanned links
│   ├── storage.ts           # Temporary storage of the first scanned part
│   ├── qrcode.ts            # QR code generation and preview
│   ├── qrScanner.ts         # Camera access and QR code decoding
│   ├── pdf.ts               # PDF generation
│   ├── browserCompat.ts     # Browser feature check
│   ├── notifications.ts     # Toast notifications
│   ├── dom.ts               # DOM helpers
│   ├── test/                # Unit tests, including printed-document fixtures
│   └── style.css            # Global styles
├── public/sw.js            # Removes the service worker used by earlier versions
├── index.html              # Landing page
├── encrypt.html            # Encryption interface
└── decrypt.html            # Decryption interface
```

## Building and Deployment

### Build

```bash
npm run build
```

This type-checks the code and bundles the website and the offline recovery page into the `dist/` directory.

### Deploy to GitHub Pages

Every push to `main` is tested, built and deployed by the GitHub Actions workflow in `.github/workflows/deploy.yml`.
The actions it uses are pinned to the commits of specific releases.

## Browser Compatibility

Requires a modern browser with support for the Web Crypto API and the Compression Streams API (`deflate-raw`):
- Chrome/Edge 103+
- Firefox 113+
- Safari 16.4+ (including iOS)

## Privacy & Security Considerations

- **No telemetry**: The application doesn't collect any data
- **No external requests**: All processing happens locally
- **Open source**: The code is fully transparent and auditable
- **No dependencies at runtime**: All libraries are bundled at build time

### Recommendations

- Print QR codes immediately after generation
- Store printed documents in secure, separate locations
- Delete both PDF files after printing; never keep them together on one device or in cloud storage
- Test the recovery process to ensure both QR codes work
- Keep printed documents in fire-proof/water-proof containers if possible
- Keep a copy of the offline recovery page with the documents, in case this website is no longer available

## License

This project is open source and available under the MIT License.
