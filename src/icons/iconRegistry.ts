import type { IconGroupMeta, TablerIconEntry } from './iconTypes'

export const ICON_GROUPS: IconGroupMeta[] = [
  { id: 'housing', label: 'Home & Household', kind: 'expense' },
  { id: 'food', label: 'Food & Groceries', kind: 'expense' },
  { id: 'transport', label: 'Transport & Vehicles', kind: 'expense' },
  { id: 'bills', label: 'Bills & Utilities', kind: 'expense' },
  { id: 'health', label: 'Health & Care', kind: 'expense' },
  { id: 'education', label: 'Education', kind: 'expense' },
  { id: 'lifestyle', label: 'Lifestyle & Travel', kind: 'expense' },
  { id: 'family', label: 'Family & Social', kind: 'expense' },
  { id: 'finance', label: 'Financial Commitments', kind: 'expense' },
  { id: 'income', label: 'Income & Earnings', kind: 'income' },
  { id: 'operations', label: 'Internal Operations', kind: 'operation' },
  { id: 'other', label: 'General & Other', kind: 'all' },
]

export const ICON_REGISTRY: TablerIconEntry[] = [
  // ── A. EXPENSE: Housing & Household ──────────────────────────────────────
  { id: 'expense.housing.rent', tablerName: 'IconHome', label: 'Rent', group: 'housing', kind: 'expense', keywords: ['rent', 'housing', 'apartment', 'house', 'home'], defaultColor: '#5E35B1' },
  { id: 'expense.housing.mortgage', tablerName: 'IconBuildingBank', label: 'Mortgage', group: 'housing', kind: 'expense', keywords: ['mortgage', 'home loan', 'property'], defaultColor: '#4527A0' },
  { id: 'expense.housing.maintenance', tablerName: 'IconTools', label: 'Home Maintenance', group: 'housing', kind: 'expense', keywords: ['maintenance', 'plumbing', 'upkeep'], defaultColor: '#6D4C41' },
  { id: 'expense.housing.repairs', tablerName: 'IconHammer', label: 'Repairs', group: 'housing', kind: 'expense', keywords: ['repairs', 'fix', 'renovation', 'carpentry'], defaultColor: '#8D6E63' },
  { id: 'expense.housing.furniture', tablerName: 'IconArmchair', label: 'Furniture', group: 'housing', kind: 'expense', keywords: ['furniture', 'sofa', 'decor', 'chair'], defaultColor: '#795548' },
  { id: 'expense.housing.appliances', tablerName: 'IconWashMachine', label: 'Appliances', group: 'housing', kind: 'expense', keywords: ['appliances', 'fridge', 'washer', 'microwave'], defaultColor: '#546E7A' },
  { id: 'expense.housing.cleaning', tablerName: 'IconSpray', label: 'Cleaning & Supplies', group: 'housing', kind: 'expense', keywords: ['cleaning', 'supplies', 'detergent', 'laundry', 'household'], defaultColor: '#00838F' },
  { id: 'expense.housing.security', tablerName: 'IconShieldLock', label: 'Home Security', group: 'housing', kind: 'expense', keywords: ['security', 'guard', 'alarm', 'cctv'], defaultColor: '#37474F' },

  // ── A. EXPENSE: Food & Groceries ─────────────────────────────────────────
  { id: 'expense.food.groceries', tablerName: 'IconShoppingCart', label: 'Groceries', group: 'food', kind: 'expense', keywords: ['groceries', 'supermarket', 'market', 'produce', 'naivas', 'carrefour'], defaultColor: '#2E7D32' },
  { id: 'expense.food.restaurants', tablerName: 'IconToolsKitchen2', label: 'Restaurants & Dining', group: 'food', kind: 'expense', keywords: ['food', 'dining', 'restaurant', 'meal', 'lunch', 'dinner'], defaultColor: '#E65100' },
  { id: 'expense.food.fastfood', tablerName: 'IconBurger', label: 'Fast Food', group: 'food', kind: 'expense', keywords: ['fast food', 'burger', 'pizza', 'takeaway'], defaultColor: '#EF6C00' },
  { id: 'expense.food.coffee', tablerName: 'IconCoffee', label: 'Coffee & Tea', group: 'food', kind: 'expense', keywords: ['coffee', 'tea', 'cafe', 'java', 'espresso'], defaultColor: '#6D4C41' },
  { id: 'expense.food.snacks', tablerName: 'IconCookie', label: 'Snacks', group: 'food', kind: 'expense', keywords: ['snacks', 'bakery', 'pastry', 'treats'], defaultColor: '#F57C00' },
  { id: 'expense.food.delivery', tablerName: 'IconMoped', label: 'Food Delivery', group: 'food', kind: 'expense', keywords: ['delivery', 'glovo', 'uber eats', 'jumia food'], defaultColor: '#D84315' },
  { id: 'expense.food.beverages', tablerName: 'IconBottle', label: 'Beverages', group: 'food', kind: 'expense', keywords: ['beverages', 'drinks', 'juice', 'soda', 'water bottle'], defaultColor: '#0288D1' },

  // ── A. EXPENSE: Transport & Vehicles ─────────────────────────────────────
  { id: 'expense.transport.public', tablerName: 'IconBus', label: 'Public Transport', group: 'transport', kind: 'expense', keywords: ['public transport', 'bus', 'matatu', 'train', 'commute', 'fare'], defaultColor: '#1565C0' },
  { id: 'expense.transport.fuel', tablerName: 'IconGasStation', label: 'Fuel', group: 'transport', kind: 'expense', keywords: ['fuel', 'petrol', 'diesel', 'gas', 'shell', 'total', 'rubis'], defaultColor: '#D84315' },
  { id: 'expense.transport.taxi', tablerName: 'IconCar', label: 'Taxi & Ride-Hailing', group: 'transport', kind: 'expense', keywords: ['transport', 'transportation', 'taxi', 'uber', 'bolt', 'little', 'cab', 'car'], defaultColor: '#1976D2' },
  { id: 'expense.transport.parking', tablerName: 'IconParkingCircle', label: 'Parking', group: 'transport', kind: 'expense', keywords: ['parking', 'garage', 'lot'], defaultColor: '#0277BD' },
  { id: 'expense.transport.maintenance', tablerName: 'IconEngine', label: 'Vehicle Maintenance', group: 'transport', kind: 'expense', keywords: ['vehicle maintenance', 'mechanic', 'service', 'tyres', 'oil'], defaultColor: '#455A64' },
  { id: 'expense.transport.insurance', tablerName: 'IconShieldCheck', label: 'Car Insurance', group: 'transport', kind: 'expense', keywords: ['car insurance', 'motor insurance', 'cover'], defaultColor: '#283593' },
  { id: 'expense.transport.registration', tablerName: 'IconId', label: 'Vehicle Registration', group: 'transport', kind: 'expense', keywords: ['registration', 'license', 'ntsa', 'inspection'], defaultColor: '#3949AB' },
  { id: 'expense.transport.tolls', tablerName: 'IconRoad', label: 'Tolls & Expressway', group: 'transport', kind: 'expense', keywords: ['tolls', 'expressway', 'highway'], defaultColor: '#546E7A' },
  { id: 'expense.transport.motorbike', tablerName: 'IconMotorbike', label: 'Motorcycle & Boda', group: 'transport', kind: 'expense', keywords: ['motorcycle', 'boda', 'motorbike', 'scooter'], defaultColor: '#00838F' },
  { id: 'expense.transport.bicycle', tablerName: 'IconBike', label: 'Bicycle', group: 'transport', kind: 'expense', keywords: ['bicycle', 'cycling', 'bike'], defaultColor: '#00897B' },

  // ── A. EXPENSE: Bills & Utilities ────────────────────────────────────────
  { id: 'expense.bills.electricity', tablerName: 'IconBolt', label: 'Electricity', group: 'bills', kind: 'expense', keywords: ['electricity', 'kplc', 'tokens', 'power'], defaultColor: '#F9A825' },
  { id: 'expense.bills.water', tablerName: 'IconDroplet', label: 'Water', group: 'bills', kind: 'expense', keywords: ['water', 'sewerage', 'borehole'], defaultColor: '#0288D1' },
  { id: 'expense.bills.gas', tablerName: 'IconFlame', label: 'Cooking Gas', group: 'bills', kind: 'expense', keywords: ['gas', 'lpg', 'cylinder', 'cooking'], defaultColor: '#EF6C00' },
  { id: 'expense.bills.internet', tablerName: 'IconWifi', label: 'Internet & Wi-Fi', group: 'bills', kind: 'expense', keywords: ['internet', 'wifi', 'fiber', 'safaricom home', 'zuku', 'starlink'], defaultColor: '#1565C0' },
  { id: 'expense.bills.mobile', tablerName: 'IconDeviceMobile', label: 'Mobile & Airtime', group: 'bills', kind: 'expense', keywords: ['mobile', 'phone', 'airtime', 'bundles', 'data'], defaultColor: '#00897B' },
  { id: 'expense.bills.tv', tablerName: 'IconDeviceTv', label: 'Television & Streaming', group: 'bills', kind: 'expense', keywords: ['television', 'tv', 'dstv', 'gotv', 'netflix', 'cable'], defaultColor: '#6A1B9A' },
  { id: 'expense.bills.waste', tablerName: 'IconTrash', label: 'Waste Collection', group: 'bills', kind: 'expense', keywords: ['waste', 'garbage', 'trash', 'refuse'], defaultColor: '#546E7A' },
  { id: 'expense.bills.other', tablerName: 'IconReceipt2', label: 'Bills & Utilities', group: 'bills', kind: 'expense', keywords: ['utility', 'utilities', 'bill', 'bills', 'subscription'], defaultColor: '#1A237E' },

  // ── A. EXPENSE: Healthcare & Personal Care ───────────────────────────────
  { id: 'expense.health.hospital', tablerName: 'IconBuildingHospital', label: 'Hospital', group: 'health', kind: 'expense', keywords: ['health', 'hospital', 'clinic', 'medical', 'emergency'], defaultColor: '#C62828' },
  { id: 'expense.health.doctor', tablerName: 'IconStethoscope', label: 'Doctor & Consultation', group: 'health', kind: 'expense', keywords: ['doctor', 'consultation', 'checkup', 'specialist'], defaultColor: '#D32F2F' },
  { id: 'expense.health.pharmacy', tablerName: 'IconPill', label: 'Pharmacy & Medicine', group: 'health', kind: 'expense', keywords: ['pharmacy', 'chemist', 'medicine', 'drugs', 'prescription'], defaultColor: '#E53935' },
  { id: 'expense.health.dental', tablerName: 'IconDental', label: 'Dental Care', group: 'health', kind: 'expense', keywords: ['dental', 'dentist', 'teeth'], defaultColor: '#00838F' },
  { id: 'expense.health.insurance', tablerName: 'IconHeartbeat', label: 'Medical Insurance', group: 'health', kind: 'expense', keywords: ['medical insurance', 'nhif', 'sha', 'health cover'], defaultColor: '#AD1457' },
  { id: 'expense.health.fitness', tablerName: 'IconBarbell', label: 'Gym & Fitness', group: 'health', kind: 'expense', keywords: ['gym', 'fitness', 'workout', 'trainer'], defaultColor: '#2E7D32' },
  { id: 'expense.health.haircut', tablerName: 'IconScissors', label: 'Haircuts & Barber', group: 'health', kind: 'expense', keywords: ['haircut', 'barber', 'salon', 'hair'], defaultColor: '#6A1B9A' },
  { id: 'expense.health.beauty', tablerName: 'IconSparkles', label: 'Skincare & Beauty', group: 'health', kind: 'expense', keywords: ['skincare', 'beauty', 'cosmetics', 'spa'], defaultColor: '#C2185B' },
  { id: 'expense.health.hygiene', tablerName: 'IconBath', label: 'Personal Hygiene', group: 'health', kind: 'expense', keywords: ['hygiene', 'toiletries', 'soap', 'personal care'], defaultColor: '#0097A7' },

  // ── A. EXPENSE: Education & Development ──────────────────────────────────
  { id: 'expense.education.school', tablerName: 'IconSchool', label: 'School & University Fees', group: 'education', kind: 'expense', keywords: ['education', 'school', 'tuition', 'university', 'college', 'fees'], defaultColor: '#3949AB' },
  { id: 'expense.education.books', tablerName: 'IconBook', label: 'Books', group: 'education', kind: 'expense', keywords: ['books', 'textbooks', 'reading', 'library'], defaultColor: '#5E35B1' },
  { id: 'expense.education.stationery', tablerName: 'IconPencil', label: 'Stationery', group: 'education', kind: 'expense', keywords: ['stationery', 'notebooks', 'pens', 'supplies'], defaultColor: '#00838F' },
  { id: 'expense.education.courses', tablerName: 'IconCertificate', label: 'Courses & Certifications', group: 'education', kind: 'expense', keywords: ['course', 'courses', 'certification', 'exam', 'training'], defaultColor: '#1565C0' },
  { id: 'expense.education.online', tablerName: 'IconDeviceLaptop', label: 'Online Learning', group: 'education', kind: 'expense', keywords: ['online learning', 'udemy', 'coursera', 'bootcamp', 'development'], defaultColor: '#283593' },

  // ── A. EXPENSE: Lifestyle & Entertainment ────────────────────────────────
  { id: 'expense.lifestyle.shopping', tablerName: 'IconShoppingBag', label: 'Shopping', group: 'lifestyle', kind: 'expense', keywords: ['shopping', 'shop', 'store', 'mall', 'retail', 'amazon', 'jumia'], defaultColor: '#6A1B9A' },
  { id: 'expense.lifestyle.clothing', tablerName: 'IconShirt', label: 'Clothing', group: 'lifestyle', kind: 'expense', keywords: ['clothing', 'clothes', 'fashion', 'apparel'], defaultColor: '#8E24AA' },
  { id: 'expense.lifestyle.shoes', tablerName: 'IconShoe', label: 'Shoes & Footwear', group: 'lifestyle', kind: 'expense', keywords: ['shoes', 'sneakers', 'footwear'], defaultColor: '#7B1FA2' },
  { id: 'expense.lifestyle.electronics', tablerName: 'IconDeviceLaptop', label: 'Electronics & Gadgets', group: 'lifestyle', kind: 'expense', keywords: ['electronics', 'gadgets', 'laptop', 'accessories', 'tech'], defaultColor: '#37474F' },
  { id: 'expense.lifestyle.gaming', tablerName: 'IconDeviceGamepad2', label: 'Gaming', group: 'lifestyle', kind: 'expense', keywords: ['gaming', 'game', 'playstation', 'xbox', 'steam'], defaultColor: '#5E35B1' },
  { id: 'expense.lifestyle.movies', tablerName: 'IconMovie', label: 'Movies & Entertainment', group: 'lifestyle', kind: 'expense', keywords: ['entertainment', 'movie', 'movies', 'cinema', 'imax'], defaultColor: '#8E24AA' },
  { id: 'expense.lifestyle.music', tablerName: 'IconMusic', label: 'Music', group: 'lifestyle', kind: 'expense', keywords: ['music', 'spotify', 'apple music', 'concert'], defaultColor: '#D81B60' },
  { id: 'expense.lifestyle.events', tablerName: 'IconTicket', label: 'Events & Tickets', group: 'lifestyle', kind: 'expense', keywords: ['events', 'tickets', 'festival', 'show'], defaultColor: '#E65100' },
  { id: 'expense.lifestyle.sports', tablerName: 'IconBallFootball', label: 'Sports', group: 'lifestyle', kind: 'expense', keywords: ['sports', 'football', 'tennis', 'club'], defaultColor: '#2E7D32' },
  { id: 'expense.lifestyle.hobbies', tablerName: 'IconPalette', label: 'Hobbies & Crafts', group: 'lifestyle', kind: 'expense', keywords: ['hobbies', 'art', 'crafts', 'photography'], defaultColor: '#00897B' },
  { id: 'expense.lifestyle.travel', tablerName: 'IconPlane', label: 'Travel & Flights', group: 'lifestyle', kind: 'expense', keywords: ['travel', 'flight', 'flights', 'holiday', 'vacation'], defaultColor: '#0288D1' },
  { id: 'expense.lifestyle.accommodation', tablerName: 'IconBed', label: 'Accommodation & Hotels', group: 'lifestyle', kind: 'expense', keywords: ['accommodation', 'hotel', 'airbnb', 'lodge'], defaultColor: '#00695C' },

  // ── A. EXPENSE: Family & Social ──────────────────────────────────────────
  { id: 'expense.family.childcare', tablerName: 'IconBabyCarriage', label: 'Childcare & Baby', group: 'family', kind: 'expense', keywords: ['childcare', 'baby', 'diapers', 'daycare', 'kids'], defaultColor: '#EC407A' },
  { id: 'expense.family.pets', tablerName: 'IconPaw', label: 'Pets & Vet', group: 'family', kind: 'expense', keywords: ['pet', 'pets', 'dog', 'cat', 'vet'], defaultColor: '#00897B' },
  { id: 'expense.family.support', tablerName: 'IconUsersGroup', label: 'Family Support', group: 'family', kind: 'expense', keywords: ['family support', 'parents', 'black tax', 'remittance', 'relatives'], defaultColor: '#1565C0' },
  { id: 'expense.family.gifts', tablerName: 'IconGift', label: 'Gifts', group: 'family', kind: 'expense', keywords: ['gift', 'gifts', 'present', 'birthday'], defaultColor: '#D81B60' },
  { id: 'expense.family.charity', tablerName: 'IconHeartHandshake', label: 'Donations & Charity', group: 'family', kind: 'expense', keywords: ['donation', 'donations', 'charity', 'harambee', 'fundraiser'], defaultColor: '#2E7D32' },
  { id: 'expense.family.religious', tablerName: 'IconBuildingChurch', label: 'Tithe & Religious', group: 'family', kind: 'expense', keywords: ['church', 'tithe', 'offering', 'zakat', 'mosque', 'religious'], defaultColor: '#5E35B1' },
  { id: 'expense.family.celebrations', tablerName: 'IconConfetti', label: 'Weddings & Celebrations', group: 'family', kind: 'expense', keywords: ['wedding', 'weddings', 'party', 'celebration'], defaultColor: '#F57C00' },

  // ── A. EXPENSE: Financial Commitments ────────────────────────────────────
  { id: 'expense.finance.loan', tablerName: 'IconCash', label: 'Loan Repayments', group: 'finance', kind: 'expense', keywords: ['loan', 'repayment', 'fuliza', 'sacco', 'debt'], defaultColor: '#C62828' },
  { id: 'expense.finance.creditcard', tablerName: 'IconCreditCard', label: 'Credit Card Payments', group: 'finance', kind: 'expense', keywords: ['credit card', 'card payment', 'visa', 'mastercard'], defaultColor: '#283593' },
  { id: 'expense.finance.bankfees', tablerName: 'IconBuilding', label: 'Bank & Transaction Fees', group: 'finance', kind: 'expense', keywords: ['bank fee', 'fees', 'charges', 'mpesa charge', 'transaction cost'], defaultColor: '#455A64' },
  { id: 'expense.finance.taxes', tablerName: 'IconReceiptTax', label: 'Taxes', group: 'finance', kind: 'expense', keywords: ['tax', 'taxes', 'kra', 'vat', 'paye'], defaultColor: '#B71C1C' },
  { id: 'expense.finance.savings', tablerName: 'IconPigMoney', label: 'Savings Contributions', group: 'finance', kind: 'expense', keywords: ['savings', 'mmf', 'chama', 'deposit', 'emergency fund'], defaultColor: '#2E7D32' },
  { id: 'expense.finance.investments', tablerName: 'IconTrendingUp', label: 'Investments', group: 'finance', kind: 'expense', keywords: ['investment', 'investments', 'stocks', 'bonds', 'shares'], defaultColor: '#00695C' },
  { id: 'expense.finance.penalties', tablerName: 'IconAlertTriangle', label: 'Financial Penalties', group: 'finance', kind: 'expense', keywords: ['penalty', 'penalties', 'fine', 'late fee'], defaultColor: '#D84315' },
  { id: 'expense.finance.interest', tablerName: 'IconPercentage', label: 'Interest Payments', group: 'finance', kind: 'expense', keywords: ['interest', 'interest paid'], defaultColor: '#AD1457' },

  // ── A. EXPENSE: Other ────────────────────────────────────────────────────
  { id: 'expense.other.business', tablerName: 'IconBriefcase', label: 'Business & Work Expenses', group: 'other', kind: 'expense', keywords: ['business', 'work', 'office', 'client'], defaultColor: '#37474F' },
  { id: 'expense.other.government', tablerName: 'IconBuildingCommunity', label: 'Government Services', group: 'other', kind: 'expense', keywords: ['government', 'ecitizen', 'passport', 'permit'], defaultColor: '#455A64' },
  { id: 'expense.other.legal', tablerName: 'IconGavel', label: 'Legal & Professional', group: 'other', kind: 'expense', keywords: ['legal', 'lawyer', 'advocate', 'professional', 'accounting'], defaultColor: '#5D4037' },
  { id: 'expense.other.cash', tablerName: 'IconCashBanknote', label: 'Cash Withdrawals', group: 'other', kind: 'expense', keywords: ['cash', 'atm', 'withdrawal', 'agent'], defaultColor: '#00838F' },
  { id: 'expense.other.misc', tablerName: 'IconCategory', label: 'Miscellaneous', group: 'other', kind: 'expense', keywords: ['misc', 'miscellaneous', 'other', 'general'], defaultColor: '#546E7A' },

  // ── B. INCOME: Employment ────────────────────────────────────────────────
  { id: 'income.employment.salary', tablerName: 'IconWallet', label: 'Salary & Wages', group: 'income', kind: 'income', keywords: ['salary', 'wages', 'payroll', 'paycheck', 'income', 'pay'], defaultColor: '#2E7D32' },
  { id: 'income.employment.overtime', tablerName: 'IconClock', label: 'Overtime', group: 'income', kind: 'income', keywords: ['overtime', 'extra hours', 'shift'], defaultColor: '#00897B' },
  { id: 'income.employment.bonus', tablerName: 'IconAward', label: 'Bonuses & Allowances', group: 'income', kind: 'income', keywords: ['bonus', 'bonuses', 'allowance', 'allowances', 'per diem'], defaultColor: '#00695C' },
  { id: 'income.employment.commission', tablerName: 'IconChartBar', label: 'Commissions & Tips', group: 'income', kind: 'income', keywords: ['commission', 'commissions', 'tips', 'gratuity'], defaultColor: '#1B5E20' },
  { id: 'income.employment.pension', tablerName: 'IconCoins', label: 'Pension & Retirement', group: 'income', kind: 'income', keywords: ['pension', 'retirement', 'nssf', 'annuity'], defaultColor: '#388E3C' },

  // ── B. INCOME: Business & Self-Employment ────────────────────────────────
  { id: 'income.business.revenue', tablerName: 'IconBuildingStore', label: 'Business Income & Sales', group: 'income', kind: 'income', keywords: ['business income', 'sales', 'shop', 'revenue', 'store'], defaultColor: '#2E7D32' },
  { id: 'income.business.freelance', tablerName: 'IconBriefcase2', label: 'Freelancing & Consulting', group: 'income', kind: 'income', keywords: ['freelance', 'freelancing', 'consulting', 'contract', 'gig'], defaultColor: '#00838F' },
  { id: 'income.business.sidehustle', tablerName: 'IconRocket', label: 'Side Hustle & Services', group: 'income', kind: 'income', keywords: ['side hustle', 'service payment', 'hustle', 'project'], defaultColor: '#1565C0' },

  // ── B. INCOME: Investments & Assets ──────────────────────────────────────
  { id: 'income.investments.dividends', tablerName: 'IconChartLine', label: 'Dividends & Returns', group: 'income', kind: 'income', keywords: ['dividends', 'investment returns', 'capital gains', 'stocks', 'mmf'], defaultColor: '#00695C' },
  { id: 'income.investments.interest', tablerName: 'IconPercentage', label: 'Interest Earned', group: 'income', kind: 'income', keywords: ['interest earned', 'interest', 'yield', 'savings interest'], defaultColor: '#2E7D32' },
  { id: 'income.investments.rental', tablerName: 'IconHomeDollar', label: 'Rental Income', group: 'income', kind: 'income', keywords: ['rental', 'rent received', 'property income', 'airbnb'], defaultColor: '#00897B' },
  { id: 'income.investments.assetsale', tablerName: 'IconTag', label: 'Asset Sales', group: 'income', kind: 'income', keywords: ['asset sale', 'sold', 'resale'], defaultColor: '#388E3C' },

  // ── B. INCOME: Other Income ──────────────────────────────────────────────
  { id: 'income.other.gifts', tablerName: 'IconGift', label: 'Gifts Received', group: 'income', kind: 'income', keywords: ['gift received', 'gifts', 'cash gift'], defaultColor: '#00897B' },
  { id: 'income.other.refunds', tablerName: 'IconReceiptRefund', label: 'Refunds & Reimbursements', group: 'income', kind: 'income', keywords: ['refund', 'refunds', 'reimbursement', 'cashback', 'reversal'], defaultColor: '#0288D1' },
  { id: 'income.other.grants', tablerName: 'IconSchoolBell', label: 'Grants & Scholarships', group: 'income', kind: 'income', keywords: ['grant', 'grants', 'scholarship', 'bursary', 'stipend'], defaultColor: '#3949AB' },
  { id: 'income.other.insurance', tablerName: 'IconUmbrella', label: 'Insurance & Benefits', group: 'income', kind: 'income', keywords: ['insurance payout', 'claim', 'government benefit', 'payout'], defaultColor: '#00838F' },
  { id: 'income.other.other', tablerName: 'IconMoneybag', label: 'Other Income', group: 'income', kind: 'income', keywords: ['other income', 'misc income', 'windfall'], defaultColor: '#2E7D32' },

  // ── C. INTERNAL FINANCIAL OPERATIONS (Semantically distinct) ─────────────
  { id: 'operation.transfer.internal', tablerName: 'IconArrowsExchange', label: 'Account Transfer', group: 'operations', kind: 'operation', keywords: ['transfer', 'internal transfer', 'move money'], defaultColor: '#4F46E5' },
  { id: 'operation.transfer.in', tablerName: 'IconArrowDownLeft', label: 'Transfer Received', group: 'operations', kind: 'operation', keywords: ['transfer in', 'received transfer'], defaultColor: '#0D9488' },
  { id: 'operation.transfer.out', tablerName: 'IconArrowUpRight', label: 'Transfer Sent', group: 'operations', kind: 'operation', keywords: ['transfer out', 'sent transfer'], defaultColor: '#6366F1' },
  { id: 'operation.cash.deposit', tablerName: 'IconTransferIn', label: 'Cash Deposit', group: 'operations', kind: 'operation', keywords: ['cash deposit', 'deposit'], defaultColor: '#0D9488' },
  { id: 'operation.cash.withdrawal', tablerName: 'IconTransferOut', label: 'Cash Withdrawal', group: 'operations', kind: 'operation', keywords: ['cash withdrawal', 'withdraw'], defaultColor: '#4F46E5' },
  { id: 'operation.account.adjustment', tablerName: 'IconAdjustments', label: 'Account Adjustment', group: 'operations', kind: 'operation', keywords: ['adjustment', 'balance fix', 'opening balance'], defaultColor: '#64748B' },
  { id: 'operation.account.reconciliation', tablerName: 'IconCheckupList', label: 'Reconciliation', group: 'operations', kind: 'operation', keywords: ['reconciliation', 'audit', 'verify'], defaultColor: '#475569' },
  { id: 'operation.debt.received', tablerName: 'IconCashBanknote', label: 'Debt / Loan Received', group: 'operations', kind: 'operation', keywords: ['debt received', 'borrowed', 'loan disbursement'], defaultColor: '#7C3AED' },
]

export const ICON_BY_ID = new Map<string, TablerIconEntry>(
  ICON_REGISTRY.map((entry) => [entry.id, entry]),
)

export const ICON_BY_TABLER_NAME = new Map<string, TablerIconEntry>(
  ICON_REGISTRY.map((entry) => [entry.tablerName, entry]),
)
