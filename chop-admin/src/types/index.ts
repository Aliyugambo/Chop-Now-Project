export type UserRole =
  | 'CUSTOMER'
  | 'RESTAURANT_OWNER'
  | 'RESTAURANT_MANAGER'
  | 'RESTAURANT_STAFF'
  | 'RIDER'
  | 'SUPPORT_AGENT'
  | 'ADMIN'
  | 'SUPER_ADMIN';

export type User = {
  id: string;
  email: string;
  phone: string | null;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: string;
  isVerified: boolean;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  profileImage: string | null;
  address: Record<string, unknown> | null;
  geoLocation: Record<string, unknown> | null;
  pushToken: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

export type Restaurant = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  coverImage: string | null;
  phone: string | null;
  email: string | null;
  addressLine: string;
  city: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
  deliveryFee: number;
  minimumOrder: number;
  preparationTime: number;
  isDeliveryAvailable: boolean;
  isPickupAvailable: boolean;
  allowsScheduling: boolean;
  isOpen: boolean;
  status: string;
  ownerId: string;
  rating: number;
  ratingCount: number;
  createdAt: string;
  updatedAt: string;
};

export type Menu = {
  id: string;
  restaurantId: string;
  name: string;
  description: string | null;
};

export type MenuCategory = {
  id: string;
  menuId: string;
  name: string;
};

export type MenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  createdAt: string;
};

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED' | 'REJECTED';
export type VendorStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'PREPARING' | 'READY_FOR_PICKUP' | 'CANCELLED';

export type Order = {
  id: string;
  orderNumber: string;
  restaurantId: string;
  restaurant: { id: string; name: string };
  userId: string;
  user?: { id: string; firstName: string; lastName: string; email: string; phone: string | null };
  status: OrderStatus;
  vendorStatus: VendorStatus;
  delivery?: {
    id: string;
    status: string;
    rider?: { id: string; userId: string; status: string; isVerified: boolean } | null;
  } | null;
  total: number;
  totalPrice: number;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    totalPrice: number;
    price?: number;
  }>;
  payments: Array<{ method: string; status: string }>;
  deliveryAddress?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type VendorSummary = {
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  pendingOrders: number;
  revenue: number;
  averageOrderValue: number;
};

export type OrderStatusBreakdown = {
  status: string;
  count: number;
  revenue: number;
};

export type MonthlyRevenue = {
  month: string;
  revenue: number;
  orders: number;
};

export type TopRestaurant = {
  id: string;
  name: string;
  totalOrders: number;
  totalRevenue: number;
};

export type PendingRestaurant = {
  id: string;
  name: string;
  ownerName: string;
  createdAt: string;
};

export type AdminDashboardStats = {
  totalUsers: number;
  totalRestaurants: number;
  pendingRestaurants: number;
  pendingPayments: number;
  totalOrders: number;
  totalRevenue: number;
  ordersByStatus: OrderStatusBreakdown[];
  monthlyRevenue: MonthlyRevenue[];
  topRestaurants: TopRestaurant[];
  pendingRestaurantsList: PendingRestaurant[];
};

export type ApiResponse<T = unknown> = {
  success: boolean;
  message: string;
  data: T;
};

export const ADMIN_ROLES = new Set<UserRole>(['ADMIN', 'SUPER_ADMIN']);
export const VENDOR_ROLES = new Set<UserRole>(['RESTAURANT_OWNER', 'RESTAURANT_MANAGER']);
export const MANAGEMENT_ROLES = new Set([...ADMIN_ROLES, ...VENDOR_ROLES]);

export function isAdmin(role: UserRole): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN';
}

export function isVendor(role: UserRole): boolean {
  return role === 'RESTAURANT_OWNER' || role === 'RESTAURANT_MANAGER';
}
