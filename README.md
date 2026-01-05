# MyDompet - Personal Finance Manager

A modern, feature-rich personal finance management application built with Astro and Svelte, featuring end-to-end encryption, AI-powered insights, and OCR receipt scanning.

## Features

### Core Features
- **Transaction Management**: Track income and expenses with categories and notes
- **Budget Tracking**: Set monthly budgets with visual progress indicators
- **Financial Insights**: AI-powered smart analysis of spending patterns
- **Visual Analytics**: Interactive charts for spending by category and income vs expense trends

### Advanced Features
- **End-to-End Encryption (AES-256-GCM)**: All financial data is encrypted before being stored
- **OCR Receipt Scanner**: Extract transaction details from receipt photos using Tesseract.js
- **Recurring Transactions**: Automate regular income and expenses (daily, weekly, monthly)
- **Savings Goals**: Track progress toward financial goals with deadline monitoring
- **AI Spending Predictor**: Machine learning-based forecasting of future expenses
- **Bill Reminders**: Desktop notifications for upcoming recurring bills
- **PDF Export**: Generate comprehensive financial reports with charts
- **CSV Export**: Export transaction data for external analysis

### Data Storage
- GitHub-backed storage for transaction persistence
- Client-side encryption ensures data privacy
- Offline-first with localStorage for app settings

## Tech Stack

- **Frontend Framework**: Astro + Svelte 5
- **Styling**: Tailwind CSS 4
- **Charts**: Chart.js
- **OCR**: Tesseract.js
- **Encryption**: Web Crypto API (AES-256-GCM)
- **PDF Generation**: jsPDF + html2canvas
- **Icons**: Lucide Svelte
- **Storage**: GitHub API + localStorage

## Prerequisites

- Node.js 18+ and npm
- GitHub account for data storage
- Modern web browser with Web Crypto API support

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Dompet
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory:
```env
GITHUB_TOKEN=your_github_personal_access_token
GITHUB_USER=your_github_username
GITHUB_REPO=your_repository_name
GITHUB_FILE_PATH=path/to/data.json
ENCRYPTION_KEY=your_strong_encryption_key_min_16_chars
```

4. Start the development server:
```bash
npm run dev
```

5. Build for production:
```bash
npm run build
```

## Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `GITHUB_TOKEN` | GitHub Personal Access Token with repo access | Yes |
| `GITHUB_USER` | Your GitHub username | Yes |
| `GITHUB_REPO` | Repository name for data storage | Yes |
| `GITHUB_FILE_PATH` | Path to JSON file in repository | Yes |
| `ENCRYPTION_KEY` | Encryption key (min 16 characters) | Recommended |

### GitHub Setup

1. Create a new repository or use an existing one
2. Generate a Personal Access Token:
   - Go to GitHub Settings > Developer settings > Personal access tokens
   - Generate new token with `repo` scope
3. Initialize the data file in your repository (can be empty JSON array: `[]`)

### Encryption Setup

For maximum security:
- Use a strong, randomly generated encryption key (32+ characters recommended)
- Never commit `.env` file to version control
- Without encryption key, data will be stored in plain JSON format

## Usage

### Basic Operations

**Add Transaction**
1. Select transaction type (Income/Expense)
2. Choose category
3. Enter amount and description
4. Add optional notes
5. Click "Tambah Transaksi" or use "Scan Receipt" for OCR

**Set Budget**
1. Navigate to Budget Bulanan section
2. Enter target monthly budget
3. Click "Set" to activate tracking

**Create Savings Goal**
1. Click "Goals" button in header
2. Click "+ Tambah"
3. Enter goal name, target amount, and optional deadline
4. Track progress and add funds as you save

**Setup Recurring Transactions**
1. Click "Berulang" button in header
2. Add new recurring transaction
3. Set frequency (daily/weekly/monthly)
4. System will auto-generate transactions on schedule

### Advanced Features

**OCR Receipt Scanning**
1. Click "Scan Receipt (OCR)" button in transaction form
2. Take photo or upload receipt image
3. Click "Scan Receipt" to process
4. Review and edit extracted data
5. Click "Use This Data" to auto-fill form

**Export Reports**
- **PDF**: Click PDF button for comprehensive report with charts
- **CSV**: Click CSV button for spreadsheet-compatible export

## Project Structure

```
Dompet/
├── src/
│   ├── components/
│   │   ├── FinanceApp.svelte          # Main application component
│   │   ├── Header.svelte              # Navigation header
│   │   ├── BalanceCard.svelte         # Balance display
│   │   ├── BudgetTracker.svelte       # Budget monitoring
│   │   ├── SmartInsights.svelte       # AI insights display
│   │   ├── SavingsGoals.svelte        # Goals tracker
│   │   ├── AIPrediction.svelte        # Spending predictions
│   │   ├── BillReminders.svelte       # Bill notifications
│   │   └── ReceiptScanner.svelte      # OCR scanner
│   ├── utils/
│   │   ├── crypto.ts                  # Encryption utilities
│   │   ├── pdfExport.ts               # PDF generation
│   │   ├── formatters.js              # Data formatters
│   │   └── calculations.js            # Financial calculations
│   ├── pages/
│   │   ├── index.astro                # Main page
│   │   └── api/
│   │       └── transaksi.ts           # Transaction API
│   └── styles/
│       └── global.css                 # Global styles
├── .env                               # Environment variables
├── package.json
└── README.md
```

## Security

### Data Encryption
- All transaction data is encrypted using AES-256-GCM before storage
- Encryption key is never transmitted or stored in repository
- Data is encrypted client-side before sending to GitHub
- Only users with the encryption key can decrypt the data

### Best Practices
- Keep `.env` file private and never commit it
- Use strong encryption keys (32+ characters)
- Regularly backup your encryption key securely
- Use GitHub private repositories for additional privacy
- Enable two-factor authentication on GitHub account

## Browser Notification Permissions

For bill reminders to work:
1. Allow notification permission when prompted
2. Browser will send desktop notifications for bills due within 7 days

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

### Component Architecture

The application follows a modular component architecture:
- **Display Components**: Read-only UI elements (Header, BalanceCard, etc.)
- **Interactive Components**: Forms and user input (TransactionForm, Modals)
- **Utility Modules**: Shared functions (crypto, formatters, calculations)

### Adding New Features

1. Create component in `src/components/`
2. Add utility functions in `src/utils/`
3. Update API if data structure changes
4. Test encryption compatibility
5. Update documentation

## Responsive Design

- Mobile-first approach with Tailwind responsive classes
- Hamburger menu on mobile devices
- Charts stack vertically on small screens
- Touch-friendly buttons and inputs

## Browser Compatibility

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Modern browsers with Web Crypto API support

## Known Limitations

- Requires active internet connection for GitHub API
- OCR accuracy depends on receipt image quality
- Desktop notifications require browser permission
- Large transaction datasets may impact performance

## Troubleshooting

**500 Error on Transaction Save**
- Verify encryption key is set correctly in `.env`
- Check GitHub token has proper permissions
- Ensure GitHub repository and file path exist

**OCR Not Working**
- Verify image is clear and well-lit
- Check file size is under 5MB
- Ensure receipt text is legible

**Charts Not Displaying**
- Add some transactions first
- Check browser console for errors
- Verify Chart.js is loaded properly

## License

This project is private and proprietary.

## Support

For issues and questions, please contact the development team.

---

**Version**: 2.0.0  
**Last Updated**: January 2026
