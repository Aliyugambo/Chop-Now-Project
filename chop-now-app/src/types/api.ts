export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: { page: number; limit: number; total: number; totalPages: number };
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  role: string;
  status?: string;
  isVerified?: boolean;
  profileImage?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface RestaurantCategory {
  id: string;
  name: string;
  slug: string;
}

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  status?: string;
  logo?: string | null;
  coverImage?: string | null;
  description?: string | null;
  rating: number;
  ratingCount?: number;
  deliveryFee: number;
  minimumOrder?: number;
  isOpen: boolean;
  isDeliveryAvailable?: boolean;
  isPickupAvailable?: boolean;
  preparationTime?: number;
  categories?: Array<string | RestaurantCategory>;
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface DeliveryAddress {
  id: string;
  label?: string | null;
  addressLine: string;
  city: string;
  state: string;
  isDefault: boolean;
}

export interface Offer {
  id: string;
  code: string;
  description: string | null;
  type: 'PERCENTAGE' | 'FIXED';
  value: number;
  minimumOrder: number;
  maxDiscount: number | null;
  expiresAt: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  imageUrl?: string | null;
  categoryName?: string | null;
  status?: string;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  modifiersTotal: number;
  totalPrice: number;
  modifiers: Array<{
    modifierGroupId: string;
    modifierGroupName: string;
    modifierId: string;
    modifierName: string;
    priceAdjustment: number;
  }>;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: string;
  vendorStatus: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'PREPARING' | 'READY_FOR_PICKUP' | 'CANCELLED';
  orderType: 'DELIVERY' | 'PICKUP';
  restaurant: Pick<Restaurant, 'id' | 'name' | 'slug' | 'logo'> & { phone: string | null };
  totals: {
    subtotal: number;
    deliveryFee: number;
    serviceFee: number;
    platformFee: number;
    tax: number;
    discount: number;
    total: number;
  };
  address: {
    recipientName: string;
    recipientPhone: string;
    addressLine: string;
    city: string;
    state: string;
    latitude: number | null;
    longitude: number | null;
  } | null;
  customerNote: string | null;
  createdAt: string;
  items: OrderItem[];
  payments: Array<{
    id: string;
    amount: number;
    currency: string;
    method: 'CASH' | 'CARD' | 'WALLET' | 'TRANSFER';
    status: 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'REFUNDED';
    reference: string | null;
    paidAt: string | null;
  }>;
  delivery: {
    id: string;
    status: string;
    rider: {
      id: string;
      userId: string;
      status: string;
      isVerified: boolean;
    } | null;
  } | null;
}
