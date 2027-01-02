import { lazy } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { isAuthenticated, LOGIN_PATH } from '@/core/auth/auth.store'
import AdminLayout from '@/core/components/layout/AdminLayout'
import { RealtimeProvider } from '@/realtime/RealtimeProvider'
import CallScreen from '@/modules/call/CallScreen'
import ChatScreen from '@/modules/chat/ChatScreen'

/* Three separate apps, each with its own login, layout and routes (like Eqosy):
     /admin/*   Master Admin panel      (email + password)
     /user/*    User app, mobile view   (mobile OTP)      sides: /user/astrology and /user/shop
     /vendor/*  Astrologer / Vendor app (mobile OTP)
*/

// ---------- Admin ----------
const AdminLogin = lazy(() => import('@/modules/auth/pages/AdminLogin'))

const A = (name) => lazy(() => import(`../modules/Astrology/pages/admin/${name}.jsx`))
const AstroHome = A('AdminHome')
const AstroUsers = A('Users')
const AstroComplaints = A('Complaints')
const AstroAppRatings = A('AppRatings')
const AstroHomeTiles = A('HomeTiles')
const AstroHomeShortcuts = A('HomeShortcuts')
const AstroSpecials = A('Specials')
const AstroConsultChips = A('ConsultChips')
const AstroList = A('Astrologers')
const AstroRequests = A('JoiningRequests')
const AstroCategories = A('AstrologerCategories')
const Consultations = A('Consultations')
const Disputes = A('Disputes')
const CommHistory = A('CommunicationHistory')
const ChatTranscript = A('ChatTranscript')
const Services = A('Services')
const AiAstrologers = A('AiAstrologers')
const Horoscope = A('Horoscope')
const KundliRecords = A('KundliRecords')
const AstroTransactions = A('Transactions')
const AstroPayouts = A('Payouts')
const AstroCommission = A('Commission')
const Subscriptions = A('Subscriptions')
const AstrologerRates = A('AstrologerRates')
const Push = A('PushNotifications')
const Selfies = A('Selfies')
const PriceManagement = lazy(() => import('../modules/Global/pages/admin/PriceManagement.jsx'))
const LandingManagement = lazy(() => import('../modules/Global/pages/admin/LandingManagement.jsx'))
const LegalPages = lazy(() => import('../modules/Global/pages/admin/LegalPages.jsx'))
const MessagesEmails = lazy(() => import('../modules/Global/pages/admin/MessagesEmails.jsx'))
const BusinessSettings = lazy(() => import('../modules/Global/pages/admin/BusinessSettings.jsx'))
const AppControl = lazy(() => import('../modules/Global/pages/admin/AppControl.jsx'))
const EnvKeys = lazy(() => import('../modules/Global/pages/admin/EnvKeys.jsx'))
const DeveloperSettings = lazy(() => import('../modules/Global/pages/admin/DeveloperSettings.jsx'))
const AppCustomization = lazy(() => import('../modules/Global/pages/admin/AppCustomization.jsx'))

const E = (name) => lazy(() => import(`../modules/Ecommerce/pages/admin/${name}.jsx`))
const EcomHome = E('AdminHome')
const EcomCategories = E('Categories')
const Products = E('Products')
const VendorProducts = E('VendorProducts')
const Vendors = E('Vendors')
const Inventory = E('Inventory')
const Orders = E('Orders')
const Returns = E('Returns')
const Shipping = E('Shipping')
const Coupons = E('Coupons')
const EcomTransactions = E('Transactions')
const EcomPayouts = E('Payouts')
const TaxCharges = E('TaxCharges')
const GstReport = E('GstReport')

// ---------- User app ----------
const UserLayout = lazy(() => import('@user/components/UserLayout'))
const UserLogin = lazy(() => import('@user/pages/Login'))
// Pages sit in sub-folders (astrology/, shop/), which a variable import() can't resolve, so use a glob map.
const userPages = import.meta.glob('../modules/User/pages/**/*.jsx')
const U = (path) => lazy(userPages[`../modules/User/pages/${path}.jsx`])
const UHome = U('astrology/Home')
const UAstrologers = U('astrology/Astrologers')
const UServices = U('astrology/Services')
const UAiConsult = U('astrology/AiConsult')
const ULive = U('astrology/Live')
const UAiAstrologers = U('astrology/AiAstrologers')
const UHistory = U('History')
const UKundli = U('astrology/Kundli')
const UKundliMilan = U('astrology/KundliMilan')
const UPartnerSketch = U('astrology/PartnerSketch')
const UPalmReading = U('astrology/PalmReading')
const UMoleMeaning = U('astrology/MoleMeaning')
const USearch = U('astrology/Search')
const URashifal = U('astrology/Rashifal')
const UYearly = U('astrology/Yearly')
const UAstrologer = U('astrology/AstrologerDetail')
const USessions = U('astrology/Sessions')
const UShop = U('shop/ShopHome')
const UProduct = U('shop/ProductDetail')
const UCart = U('shop/Cart')
const UOrders = U('shop/Orders')
const UOrderTrack = U('shop/OrderTrack')
const USupport = U('shop/Support')
const UWallet = U('Wallet')
const UProfile = U('Profile')
const UPlans = U('Plans')
const UHelp = U('Help')

// ---------- Vendor app ----------
const VendorLayout = lazy(() => import('@vendor/components/VendorLayout'))
const VendorLogin = lazy(() => import('@vendor/pages/Login'))
const V = (name) => lazy(() => import(`../modules/Vendor/pages/${name}.jsx`))
const VDashboard = V('Dashboard')
const VConsultations = V('Consultations')
const VProducts = V('Products')
const VOrders = V('Orders')
const VEarnings = V('Earnings')
const VProfile = V('Profile')
const VLive = V('Live')
const VHistory = V('History')
const VSubscription = V('Subscription')

// The same partner screens serve both apps; the layout sends an account to the app that matches its type.
const PARTNER_PAGES = [
  <Route key="index" index element={<VDashboard />} />,
  <Route key="consultations" path="consultations" element={<VConsultations />} />,
  <Route key="products" path="products" element={<VProducts />} />,
  <Route key="orders" path="orders" element={<VOrders />} />,
  <Route key="earnings" path="earnings" element={<VEarnings />} />,
  <Route key="subscription" path="subscription" element={<VSubscription />} />,
  <Route key="profile" path="profile" element={<VProfile />} />,
  <Route key="live" path="live" element={<VLive />} />,
  <Route key="history" path="history" element={<VHistory />} />,
]
// DELIVERY BOY (OFF): const DeliveryLogin = lazy(() => import('../modules/Delivery/DeliveryApp.jsx').then((m) => ({ default: m.DeliveryLogin })))
// DELIVERY BOY (OFF): const DeliveryHome = lazy(() => import('../modules/Delivery/DeliveryApp.jsx'))
// DELIVERY BOY (OFF): const Zones = lazy(() => import('../modules/Ecommerce/pages/admin/Delivery.jsx').then((m) => ({ default: m.Zones })))
const EcomSupport = lazy(() => import('../modules/Ecommerce/pages/admin/Support.jsx'))
const Couriers = lazy(() => import('../modules/Ecommerce/pages/admin/Delivery.jsx').then((m) => ({ default: m.Couriers })))
// DELIVERY BOY (OFF): const DeliveryBoys = lazy(() => import('../modules/Ecommerce/pages/admin/Delivery.jsx'))
// DELIVERY BOY (OFF): const DeliveryLoginSettings = lazy(() => import('../modules/Global/pages/admin/DeliveryLoginSettings.jsx'))
const LegalPage = lazy(() => import('../modules/Landing/LegalPage.jsx'))
const SupportPage = lazy(() => import('../modules/Landing/SupportPage.jsx'))
const Landing = lazy(() => import('../modules/Landing/Landing.jsx'))
const NotFound = lazy(() => import('@/modules/auth/pages/NotFound'))

const Protected = ({ role }) => (isAuthenticated(role) ? <Outlet /> : <Navigate to={LOGIN_PATH[role]} replace />)

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public website; its buttons lead into the user app (login first if needed). */}
      <Route path="/" element={<Landing />} />
      <Route path="/terms" element={<LegalPage slug="terms" />} />
      <Route path="/privacy" element={<LegalPage slug="privacy" />} />
      <Route path="/refund" element={<LegalPage slug="refund" />} />
      <Route path="/support" element={<SupportPage />} />
      <Route path="/support/partner" element={<SupportPage audience="vendor" />} />
      <Route path="/legal/:audience/:slug" element={<LegalPage />} />

      {/* ---- Admin ---- */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route element={<Protected role="admin" />}>
        <Route element={<RealtimeProvider role="admin" />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="astrology" replace />} />

          <Route path="astrology">
            <Route index element={<AstroHome />} />
            <Route path="users" element={<AstroUsers />} />
            <Route path="complaints" element={<AstroComplaints />} />
            <Route path="app-ratings" element={<AstroAppRatings />} />
            <Route path="home-shortcuts" element={<AstroHomeShortcuts />} />
            <Route path="home-tiles" element={<AstroHomeTiles />} />
            <Route path="specials" element={<AstroSpecials />} />
            <Route path="consult-chips" element={<AstroConsultChips />} />
            <Route path="astrologers" element={<AstroList />} />
            <Route path="astrologers/requests" element={<AstroRequests />} />
            <Route path="astrologers/categories" element={<AstroCategories />} />
            <Route path="consultations" element={<Consultations />} />
            <Route path="disputes" element={<Disputes />} />
            <Route path="chats" element={<CommHistory />} />
            <Route path="chats/:id" element={<ChatTranscript />} />
            <Route path="services" element={<Services />} />
            <Route path="ai-astrologers" element={<AiAstrologers />} />
            <Route path="horoscope" element={<Horoscope />} />
            <Route path="kundli-records" element={<KundliRecords />} />
            <Route path="transactions" element={<AstroTransactions />} />
            <Route path="payouts" element={<AstroPayouts />} />
            <Route path="commission" element={<AstroCommission />} />
            <Route path="pricing" element={<PriceManagement />} />
            <Route path="selfies" element={<Selfies />} />
            <Route path="subscriptions" element={<Subscriptions />} />
            <Route path="rates" element={<AstrologerRates />} />
            <Route path="banners" element={<Navigate to="/admin/global/slider" replace />} />
            <Route path="push" element={<Push />} />
            <Route path="reports" element={<Navigate to="/admin/astrology/consultations" replace />} />
            <Route path="settings" element={<Navigate to="/admin/global/settings" replace />} />
          </Route>

          <Route path="global">
            <Route path="business" element={<BusinessSettings />} />
            <Route path="env" element={<EnvKeys />} />
            <Route path="images" element={<Navigate to="/admin/global/business" replace />} />
            <Route path="developer" element={<DeveloperSettings />} />
            <Route index element={<Navigate to="login-screens" replace />} />
            <Route path="customization" element={<Navigate to="/admin/global/login-screens" replace />} />
            <Route path="login-screens" element={<AppCustomization page="login" />} />
            {/* DELIVERY BOY (OFF): <Route path="login-delivery" element={<DeliveryLoginSettings />} /> */}
            <Route path="login-vendor" element={<AppCustomization page="loginVendor" />} />
            <Route path="login-astrologer" element={<AppCustomization page="loginAstrologer" />} />
            <Route path="colours" element={<AppCustomization page="colours" />} />
            <Route path="slider" element={<AppCustomization page="slider" />} />
            <Route path="poster" element={<AppCustomization page="poster" />} />
            <Route path="signup" element={<AppCustomization page="signup" />} />
            <Route path="partner-signup" element={<AppCustomization page="partnerSignup" />} />
            <Route path="partner-colours" element={<AppCustomization page="partnerColours" />} />
            <Route path="landing" element={<LandingManagement />} />
            <Route path="legal" element={<LegalPages />} />
            <Route path="messages" element={<MessagesEmails />} />
            <Route path="settings" element={<Navigate to="/admin/global/control" replace />} />
            <Route path="control" element={<AppControl />} />
          </Route>

          <Route path="ecommerce">
            <Route index element={<EcomHome />} />
            <Route path="categories" element={<EcomCategories />} />
            <Route path="products" element={<Products />} />
            <Route path="vendors" element={<Vendors />} />
            {/* DELIVERY BOY (OFF): <Route path="zones" element={<Zones />} /> */}
            {/* DELIVERY BOY (OFF): <Route path="delivery-boys" element={<DeliveryBoys />} /> */}
            <Route path="couriers" element={<Couriers />} />
            <Route path="support" element={<EcomSupport />} />
            <Route path="vendor-products" element={<VendorProducts />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="orders" element={<Orders />} />
            <Route path="returns" element={<Returns />} />
            <Route path="shipping" element={<Shipping />} />
            <Route path="coupons" element={<Coupons />} />
            <Route path="transactions" element={<EcomTransactions />} />
            <Route path="payouts" element={<EcomPayouts />} />
            <Route path="commission" element={<Navigate to="/admin/ecommerce/tax-charges?tab=commission" replace />} />
            <Route path="tax-charges" element={<TaxCharges />} />
            <Route path="pricing" element={<PriceManagement only="shop" />} />
            <Route path="reports" element={<Navigate to="/admin/ecommerce/orders" replace />} />
            <Route path="gst-report" element={<GstReport />} />
          </Route>
        </Route>
        </Route>
      </Route>

      {/* ---- User app ---- */}
      <Route path="/user/login" element={<UserLogin />} />
      <Route element={<Protected role="user" />}>
        <Route element={<RealtimeProvider role="user" />}>
        <Route path="/user" element={<UserLayout />}>
          <Route index element={<Navigate to="astrology" replace />} />
          <Route path="astrology">
            <Route index element={<UHome />} />
            <Route path="astrologers" element={<UAstrologers />} />
            <Route path="astrologers/:id" element={<UAstrologer />} />
            <Route path="services" element={<UServices />} />
            <Route path="ai" element={<UAiConsult />} />
            <Route path="ai-astrologers" element={<UAiAstrologers />} />
            <Route path="live" element={<ULive />} />
            <Route path="live/:id" element={<ULive />} />
            <Route path="kundli" element={<UKundli />} />
            <Route path="kundli-milan" element={<UKundliMilan />} />
            <Route path="partner-sketch" element={<UPartnerSketch />} />
            <Route path="palm-reading" element={<UPalmReading />} />
            <Route path="mole-meaning" element={<UMoleMeaning />} />
            <Route path="search" element={<USearch />} />
            <Route path="rashifal" element={<URashifal />} />
            <Route path="yearly/:topic" element={<UYearly />} />
            <Route path="sessions" element={<USessions />} />
          </Route>
          <Route path="shop">
            <Route index element={<UShop />} />
            <Route path="product/:id" element={<UProduct />} />
            <Route path="cart" element={<UCart />} />
            <Route path="orders" element={<UOrders />} />
            <Route path="orders/:id" element={<UOrderTrack />} />
            <Route path="support" element={<USupport />} />
          </Route>
          <Route path="wallet" element={<UWallet />} />
          <Route path="profile" element={<UProfile />} />
          <Route path="plans" element={<UPlans />} />
          <Route path="help" element={<UHelp />} />
          <Route path="history" element={<UHistory />} />
        </Route>
        <Route path="/user/call/:id" element={<CallScreen role="user" />} />
        <Route path="/user/chat/:id" element={<ChatScreen role="user" />} />
        </Route>
      </Route>

      {/* ---- DELIVERY BOY (OFF): delivery boy app ----
      <Route path="/delivery/login" element={<DeliveryLogin />} />
      <Route element={<Protected role="delivery" />}>
        <Route element={<RealtimeProvider role="delivery" />}>
          <Route path="/delivery" element={<DeliveryHome />} />
        </Route>
      </Route>
      */}

      {/* ---- Vendor / Astrologer app ---- */}
      {/* partner logins: the box to choose, and one direct page for each kind */}
      <Route path="/partner/login" element={<VendorLogin />} />
      <Route path="/astrologer/login" element={<VendorLogin kind="astrologer" />} />
      <Route path="/vendor/login" element={<VendorLogin kind="vendor" />} />
      <Route path="/astrology/login" element={<Navigate to="/astrologer/login" replace />} />
      <Route element={<Protected role="vendor" />}>
        <Route element={<RealtimeProvider role="vendor" />}>
        <Route path="/vendor" element={<VendorLayout />}>{PARTNER_PAGES}</Route>
        <Route path="/vendor/call/:id" element={<CallScreen role="vendor" />} />
        <Route path="/vendor/chat/:id" element={<ChatScreen role="vendor" />} />
        <Route path="/astrologer" element={<VendorLayout />}>{PARTNER_PAGES}</Route>
        <Route path="/astrologer/call/:id" element={<CallScreen role="vendor" />} />
        <Route path="/astrologer/chat/:id" element={<ChatScreen role="vendor" />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
