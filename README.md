# Certify — Certificate Verifier

A web app that verifies the authenticity of certificates using OCR technology. Upload a certificate image and Certify will extract the text, match it against a database, and tell you if it's legitimate or forged.

## Live Demo
🔗 https://vishnu3105.github.io/certify

## Features
- Upload any certificate image (PNG, JPG)
- Extracts text using Tesseract.js OCR — runs entirely in the browser
- Matches Certificate ID and name against a database
- Detects forgery if name doesn't match the record
- Admin panel to add, edit, and delete certificates
- Data persists using localStorage

## How It Works
1. Go to the **Database** tab and add a certificate record
2. Go to the **Verify** tab and upload a certificate image
3. Tesseract OCR reads the image and extracts the text
4. The app matches the Certificate ID and name against the database
5. Returns Verified or Unverified with full field breakdown

## Tech Stack
- HTML, CSS, JavaScript
- Tesseract.js for OCR
- localStorage for database

## Project Status
Prototype — built as a learning project and portfolio piece.

## Author
Vishnu N — github.com/vishnu3105
