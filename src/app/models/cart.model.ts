export interface Product {
  id: string;
  imgSrc: string;
  title: string;
  description: string;
  dataName: string;
  price: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CustomerDetails {
  name: string;
  phone: string;
  address: string;
  notes?: string;
}

export interface OrderItemPayload {
  id: string;
  title: string;
  category: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderPayload {
  orderId: string;
  timestamp: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
  items: OrderItemPayload[];
  itemsSummary: string;
  totalItems: number;
  totalAmount: number;
  currency: string;
}

export interface OrderSubmissionResult {
  order: OrderPayload;
  whatsappUrl: string;
  upiUri: string;
  paymentAccessToken: string;
  sheetConfigured: boolean;
  sheetLogged: boolean;
  sheetError?: string;
  firebaseLogged: boolean;
  firebaseError?: string;
}

export interface PaymentSubmissionResult {
  amount: number;
  submittedAt: string;
}
