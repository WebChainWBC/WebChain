# WebChain Design Guidelines

## Design Approach: Technical Dashboard System

**Selected Approach:** Hybrid system drawing from **Etherscan's data clarity** + **Linear's modern typography** + **Coinbase's trustworthy interface patterns**

This blockchain application demands information density with clarity, real-time data visualization, and trust signals throughout.

---

## Typography System

**Font Stack:**
- Primary: Inter (Google Fonts) - headings, UI labels, buttons
- Monospace: JetBrains Mono (Google Fonts) - addresses, hashes, code blocks, transaction IDs

**Hierarchy:**
- Page Headers: text-3xl font-bold (Inter)
- Section Headers: text-xl font-semibold
- Subsection Headers: text-lg font-medium
- Body Text: text-base font-normal
- Data Labels: text-sm font-medium uppercase tracking-wide
- Data Values: text-base font-mono (JetBrains Mono)
- Small Print/Meta: text-xs font-normal

---

## Layout System

**Spacing Primitives:** Tailwind units of **2, 4, 6, 8, 12, 16** (e.g., p-4, gap-8, mb-12)

**Application Shell:**
- Left sidebar navigation: w-64 with fixed positioning
- Main content area: ml-64 with max-w-7xl mx-auto px-8
- Top status bar: h-14 sticky showing sync status, network, peer count
- Responsive: sidebar collapses to hamburger menu on mobile (< lg breakpoint)

**Section Spacing:**
- Page top padding: pt-8
- Section vertical gaps: space-y-8
- Card/component internal padding: p-6
- Form field spacing: space-y-4

---

## Navigation Structure

**Sidebar Menu (Fixed Left):**
- Dashboard (overview metrics)
- Explorer (blocks & transactions search)
- Wallet (balance, send, receive, history)
- Mining (controls, stats, earnings)
- Peers (P2P network visualization)
- Settings (configuration, backup/export)

**Status Bar (Top):**
- Left: Network indicator badge (Mainnet/Testnet/Devnet)
- Center: Sync status with progress bar + "Block 123,456 / 123,500"
- Right: Peer count badge + wallet balance summary

---

## Component Library

### Data Display Components

**Stat Cards (Dashboard):**
- Grid layout: grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6
- Each card: rounded-lg border shadow-sm p-6
- Structure: Label (text-sm uppercase tracking-wide) + Value (text-2xl font-bold) + Trend indicator (optional)

**Transaction Table:**
- Sticky header row with sortable columns
- Columns: TxID (truncated with hover tooltip), From/To addresses (truncated), Amount (right-aligned), Confirmations (badge), Time (relative)
- Row height: py-4, zebra striping via bg-opacity
- Pagination controls at bottom: showing "1-50 of 1,234"

**Block Detail Card:**
- Two-column layout on desktop (grid-cols-2)
- Left column: Block header fields (Height, Hash, Previous Hash, Timestamp, Nonce, Difficulty)
- Right column: Merkle Root visualization, Transaction count, Miner reward
- All hashes in monospace with copy-to-clipboard icon buttons

### Interactive Components

**Search Bar (Explorer):**
- Prominent placement: sticky at top of explorer section
- Full-width input with rounded-lg, h-12
- Placeholder: "Search by block height, hash, transaction ID, or address..."
- Icon: search icon left, clear button right (when populated)

**Send Transaction Form:**
- Multi-step visual progression: (1) Amount & Recipient → (2) Fee Selection → (3) Review & Sign
- Amount input: Large text-2xl input for amount with max button
- Fee selector: Three radio cards (Low/Medium/High) showing estimated time and fee in WBC
- Address input: Full-width with QR scan button, address book dropdown
- Preview section: bordered card showing raw transaction hex in monospace

**Mining Controls:**
- Toggle switch for start/stop (large, prominent)
- Thread count slider with value display
- Real-time hashrate: text-3xl font-bold with animated counting effect
- Last block reward: highlighted in success treatment
- Progress indicator: circular progress showing nonce attempts

### Wallet Components

**Wallet Creation Wizard:**
- Step indicator at top (1/3, 2/3, 3/3)
- Step 1: Create new vs Import existing (large card choices)
- Step 2: Mnemonic display with numbered grid (grid-cols-3 md:grid-cols-4)
- Step 3: Confirm seed phrase with input fields
- Warning banners: prominent "Never share your seed phrase" with icon

**Receive Address Display:**
- QR code: centered, size w-48 h-48
- Address: Full address in monospace, text-lg, with copy button
- Alternative formats: Tabs for QR / Text / Share options

### Settings & Configuration

**Settings Panels:**
- Tabbed interface: Network, Storage, Security, Advanced
- Form layout: two-column grid (label left, control right) for desktop
- Input groups with help text below each field
- Save/Reset buttons: sticky footer bar

**Peer Connection Card:**
- Peer list: each peer as card showing: Peer ID (truncated), IP:Port, Height, Latency (ms), Status badge
- Grid layout: grid-cols-1 md:grid-cols-2 gap-4
- Add peer button: prominent CTA at top-right
- Connection status: visual indicators (connected/connecting/failed)

---

## Accessibility & UX Patterns

**Consistent Form Inputs:**
- All text inputs: h-11, rounded-md, border, px-4
- Labels: text-sm font-medium mb-2
- Helper text: text-xs mt-1
- Error states: border treatment + text-sm error message

**Loading States:**
- Skeleton screens for data tables (animated pulse)
- Inline spinners for button actions
- Progress bars for sync/loading operations

**Empty States:**
- Centered content with icon (w-16 h-16), heading, description, and CTA
- Used in: No transactions, No peers, No mining history

**Confirmation Dialogs:**
- Modal overlay for destructive actions (delete wallet, reset settings)
- Clear action buttons: "Cancel" (secondary) vs "Confirm" (primary danger)

---

## Key Screens Layout

### Dashboard (Landing)
- Hero stats row: 4 metric cards (Block Height, Network Hashrate, Your Balance, Peer Count)
- Recent blocks table: last 10 blocks with link to explorer
- Network activity chart: block times visualization (optional)
- Quick actions: Send, Receive, Mine buttons

### Explorer
- Search bar (sticky)
- Two-tab view: Blocks / Transactions
- Results as paginated tables
- Detail views: full-screen panel with back navigation

### Wallet
- Three-column layout: Balances sidebar (left) | Main view (center) | Quick receive (right)
- Main view switches: Send / Receive / History / Settings
- Transaction history: full-width table with filtering

### Mining
- Control panel card (top): Start/Stop, Thread selector, Coinbase address
- Live stats: grid of metric cards (Hashrate, Shares, Last block, Earnings)
- Mining history table: recent successful blocks

---

## Images

**No hero images.** This is a technical application where data visualization and functionality take priority. The interface should feel professional and tool-focused rather than marketing-oriented.

---

## Visual Treatment Principles

- **Data First:** Information hierarchy favors readability and scannability
- **Trust Signals:** Consistent use of badges, status indicators, confirmation states
- **Monospace for Technical Data:** All addresses, hashes, hex values use JetBrains Mono
- **Generous White Space:** Despite information density, maintain breathing room between sections
- **Clear Action Hierarchy:** Primary actions prominent, secondary actions subtle but accessible
- **Real-time Feedback:** Loading, processing, success states clearly communicated