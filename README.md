# MyDompet - Personal Finance Manager

Modern personal finance management application with AI-powered receipt scanning and end-to-end encryption.

## Key Features

- Transaction tracking with categories and notes
- Monthly budget monitoring with visual indicators
- AI receipt scanner using Google Gemini 2.5 Flash
- Recurring transactions (daily, weekly, monthly)
- Savings goals with deadline tracking
- Bill reminders with notifications
- Interactive charts (spending by category, income vs expense trends)
- PDF and CSV export
- End-to-end encryption (AES-256-GCM)
- Indonesian date/time format (WIB timezone)
- Full accessibility compliance

## Tech Stack

- **Frontend**: Astro + Svelte 5
- **Styling**: Tailwind CSS 4
- **Charts**: Chart.js
- **AI**: Google Gemini 2.5 Flash
- **Encryption**: Web Crypto API
- **Storage**: GitHub API + localStorage

## Prerequisites

- Node.js 18+
- GitHub account
- Google Gemini AI API key (free from [AI Studio](https://aistudio.google.com/app/apikey))

## Installation

1. Clone and install dependencies:
```bash
git clone <repository-url>
cd Dompet
npm install
```

2. Configure environment:
```bash
cp .env.example .env
```

3. Edit `.env` with your credentials:
```env
GEMINI_API_KEY=your_gemini_api_key
GITHUB_TOKEN=your_github_token
GITHUB_USER=your_username
GITHUB_REPO=your_repo_name
GITHUB_FILE_PATH=data/transactions.json
ENCRYPTION_KEY=your_encryption_key
```

4. Start development server:
```bash
npm run dev
```

## Environment Variables

| Variable           | Description                   | Required    |
| ------------------ | ----------------------------- | ----------- |
| `GEMINI_API_KEY`   | Google Gemini AI API key      | Yes         |
| `GITHUB_TOKEN`     | GitHub Personal Access Token  | Yes         |
| `GITHUB_USER`      | GitHub username               | Yes         |
| `GITHUB_REPO`      | Repository name               | Yes         |
| `GITHUB_FILE_PATH` | Path to data file             | Yes         |
| `ENCRYPTION_KEY`   | Encryption key (min 16 chars) | Recommended |

## Usage

### Adding Transactions

1. Select transaction type (Income/Expense)
2. Choose category
3. Enter amount and description
4. Optional: Add notes
5. Click "Tambah Transaksi" or use AI scanner

### AI Receipt Scanner

1. Click "AI Scan Receipt (Gemini)"
2. Upload or capture receipt photo
3. Click "Scan Receipt"
4. Review extracted data (merchant, amount, category, items)
5. Edit if needed
6. Click "Use This Data"

### Setting Budget

1. Navigate to Budget section
2. Enter monthly budget
3. Track spending progress

### Recurring Transactions

1. Click "Berulang" button
2. Add transaction details
3. Set frequency
4. System auto-generates based on schedule

### Savings Goals

1. Click "Goals" button
2. Create new goal with target amount
3. Set optional deadline
4. Track progress

## Project Structure

```
src/
├── components/          # Svelte components
│   ├── FinanceApp.svelte
│   ├── ReceiptScanner.svelte
│   └── ...
├── pages/
│   ├── index.astro
│   └── api/
│       ├── transaksi.ts
│       └── scan-receipt.ts
└── utils/
    ├── crypto.ts
    ├── formatters.js
    └── calculations.js
```

## Security

- All transaction data encrypted with AES-256-GCM
- Client-side encryption before GitHub storage
- Encryption key never transmitted or stored remotely
- GitHub private repositories recommended

## Troubleshooting

**500 Error on Save**
- Check ENCRYPTION_KEY in .env
- Verify GitHub token permissions
- Ensure repository and file path exist

**AI Scanner Not Working**
- Verify GEMINI_API_KEY is set
- Check API key validity at AI Studio
- Ensure image is clear and under 5MB
- Check browser console for errors

**Charts Not Displaying**
- Add transactions first
- Check browser console for errors
- Verify Chart.js loaded

## Development

```bash
npm run dev      # Start dev server
npm run build    # Build for production
npm run preview  # Preview production build
```

## Known Limitations

- Requires internet for GitHub API and AI scanner
- AI accuracy depends on image quality
- Desktop notifications need browser permission
- Large datasets may impact chart performance

## Changelog

### v1.0.0 (2026-01-06)
- Initial production release
- AI receipt scanner with Gemini 2.5 Flash
- Transaction tracking with encryption
- Budget and savings goals
- Recurring transactions
- Indonesian date/time format (WIB)
- Full accessibility compliance
- PDF/CSV export

## License

Private and proprietary.

---

**Version**: 1.0.0  
**Last Updated**: 2026-01-06
