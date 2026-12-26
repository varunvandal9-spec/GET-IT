// Products Seed Data Generator with 18 realistic categories and 1000+ items

const categoriesData = [
  {
    name: "Smartphones & Tablets",
    slug: "smartphones-tablets",
    description: "Latest 5G smartphones, flagship devices, iPads, and Android tablets.",
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80",
    icon: "Smartphone"
  },
  {
    name: "Laptops & Computers",
    slug: "laptops-computers",
    description: "MacBooks, high-performance gaming laptops, ultrabooks, and workstations.",
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=600&q=80",
    icon: "Laptop"
  },
  {
    name: "Audio & Headphones",
    slug: "audio-headphones",
    description: "Wireless earbuds, noise-canceling headphones, Bluetooth soundbars, and speakers.",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
    icon: "Headphones"
  },
  {
    name: "Smartwatches & Wearables",
    slug: "smartwatches-wearables",
    description: "Fitness trackers, Apple Watches, Galaxy Watches, and luxury smart timepieces.",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80",
    icon: "Watch"
  },
  {
    name: "Cameras & Drones",
    slug: "cameras-drones",
    description: "Mirrorless 4K cameras, action cams, aerial drones, and prime lenses.",
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80",
    icon: "Camera"
  },
  {
    name: "Men's Fashion",
    slug: "mens-fashion",
    description: "Trendy shirts, formal blazers, casual jeans, jackets, and ethnic wear.",
    image: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=600&q=80",
    icon: "Shirt"
  },
  {
    name: "Women's Fashion",
    slug: "womens-fashion",
    description: "Designer dresses, tops, kurtis, western apparel, and activewear.",
    image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=600&q=80",
    icon: "Sparkles"
  },
  {
    name: "Footwear & Sneakers",
    slug: "footwear-sneakers",
    description: "Running shoes, premium leather boots, lifestyle sneakers, and sandals.",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80",
    icon: "Footprints"
  },
  {
    name: "Home & Kitchen Appliances",
    slug: "home-kitchen",
    description: "Air fryers, espresso machines, blenders, cookware sets, and vacuums.",
    image: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=600&q=80",
    icon: "Utensils"
  },
  {
    name: "Furniture & Decor",
    slug: "furniture-decor",
    description: "Ergonomic study chairs, minimal wooden desks, sofa sets, and ambient lamps.",
    image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80",
    icon: "Armchair"
  },
  {
    name: "Beauty & Grooming",
    slug: "beauty-grooming",
    description: "Skincare serums, luxury perfumes, grooming kits, and hair dryers.",
    image: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80",
    icon: "Heart"
  },
  {
    name: "Groceries & Gourmet Foods",
    slug: "groceries-gourmet",
    description: "Artisanal coffee, organic staples, dry fruits, olive oil, and health drinks.",
    image: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80",
    icon: "ShoppingBag"
  },
  {
    name: "Books & Stationery",
    slug: "books-stationery",
    description: "Bestselling novels, self-improvement books, planners, and art supplies.",
    image: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=600&q=80",
    icon: "BookOpen"
  },
  {
    name: "Sports & Fitness",
    slug: "sports-fitness",
    description: "Yoga mats, adjustable dumbbells, gym accessories, and sports gear.",
    image: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=600&q=80",
    icon: "Dumbbell"
  },
  {
    name: "Toys & Games",
    slug: "toys-games",
    description: "LEGO sets, board games, remote-control cars, and educational kits.",
    image: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=600&q=80",
    icon: "Gamepad2"
  },
  {
    name: "Bags, Backpacks & Luggage",
    slug: "bags-luggage",
    description: "Waterproof laptop backpacks, duffle bags, and polycarbonate trolley luggage.",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80",
    icon: "Briefcase"
  },
  {
    name: "Health & Personal Care",
    slug: "health-personal-care",
    description: "Digital BP monitors, pulse oximeters, massage guns, and multivitamin supplements.",
    image: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80",
    icon: "Activity"
  },
  {
    name: "Automotive & Accessories",
    slug: "automotive-accessories",
    description: "Car dash cams, tyre inflators, microfiber wash kits, and phone mounts.",
    image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80",
    icon: "Car"
  }
];

// Curated templates per category to generate 1000+ varied, realistic products
const catalogTemplates = {
  "smartphones-tablets": {
    brands: ["Apple", "Samsung", "Google", "OnePlus", "Xiaomi", "Nothing", "Motorola", "Realme"],
    models: [
      { name: "Pro Max 5G (256GB)", basePrice: 129900, image: "https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=600&q=80" },
      { name: "Ultra 5G Titanium (512GB)", basePrice: 119999, image: "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=600&q=80" },
      { name: "Pixel 9 Pro Fold (256GB)", basePrice: 109999, image: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=600&q=80" },
      { name: "Nord CE 4 5G (128GB)", basePrice: 24999, image: "https://images.unsplash.com/photo-1565849904461-04a58ad377e0?auto=format&fit=crop&w=600&q=80" },
      { name: "Phone (2a) Transparent 5G", basePrice: 23999, image: "https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=600&q=80" },
      { name: "Pad Air 11-inch Liquid Retina", basePrice: 59900, image: "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=600&q=80" },
      { name: "Galaxy Tab S9 FE+ WiFi (128GB)", basePrice: 44999, image: "https://images.unsplash.com/photo-1585790050230-5dd28404ccb9?auto=format&fit=crop&w=600&q=80" },
      { name: "Edge 50 Fusion 5G (256GB)", basePrice: 22999, image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["120Hz AMOLED Display", "Flagship Camera with OIS", "Fast 100W Charging", "Snapdragon 8 Gen 3", "All-Day 5000mAh Battery", "IP68 Water Resistance"]
  },
  "laptops-computers": {
    brands: ["Apple", "Dell", "HP", "Lenovo", "ASUS", "Acer", "MSI", "LG"],
    models: [
      { name: "MacBook Pro 16 M3 Max", basePrice: 249900, image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80" },
      { name: "XPS 15 OLED InfinityEdge", basePrice: 174999, image: "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=600&q=80" },
      { name: "ROG Zephyrus G16 Gaming Laptop", basePrice: 159990, image: "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=600&q=80" },
      { name: "ThinkPad X1 Carbon Gen 11", basePrice: 142999, image: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=600&q=80" },
      { name: "MacBook Air 13 M2 512GB", basePrice: 99900, image: "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=600&q=80" },
      { name: "Pavilion 15 Core i5 16GB RAM", basePrice: 58990, image: "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=600&q=80" },
      { name: "Gram 17 Ultra-Lightweight Laptop", basePrice: 112000, image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["Intel Core Ultra 7", "NVIDIA RTX 4070 8GB", "32GB LPDDR5X RAM", "1TB NVMe PCIe 4.0 SSD", "Thunderbolt 4 Ports", "Backlit Keyboard"]
  },
  "audio-headphones": {
    brands: ["Sony", "Bose", "Sennheiser", "Apple", "JBL", "boAt", "Marshall", "Audio-Technica"],
    models: [
      { name: "WH-1000XM5 ANC Headphones", basePrice: 26990, image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80" },
      { name: "QuietComfort 45 Wireless", basePrice: 24900, image: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=600&q=80" },
      { name: "AirPods Pro 2nd Gen USB-C", basePrice: 22900, image: "https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&w=600&q=80" },
      { name: "Momentum 4 Wireless ANC", basePrice: 27990, image: "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=600&q=80" },
      { name: "Stanmore III Bluetooth Speaker", basePrice: 34999, image: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=600&q=80" },
      { name: "Flip 6 Portable Waterproof Speaker", basePrice: 9999, image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=600&q=80" },
      { name: "Airdopes 141 True Wireless", basePrice: 1299, image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["Active Noise Cancellation", "40-Hour Battery Life", "Spatial Audio Support", "Multipoint Bluetooth 5.3", "IPX5 Water Resistant", "Deep Bass Boost"]
  },
  "smartwatches-wearables": {
    brands: ["Apple", "Samsung", "Garmin", "Fitbit", "Fossil", "Noise", "Fire-Boltt", "Amazfit"],
    models: [
      { name: "Watch Ultra 2 GPS + Cellular 49mm", basePrice: 84900, image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80" },
      { name: "Galaxy Watch 6 Classic 47mm", basePrice: 36999, image: "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=600&q=80" },
      { name: "Forerunner 965 AMOLED GPS", basePrice: 62990, image: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=600&q=80" },
      { name: "Charge 6 Advanced Health Tracker", basePrice: 14999, image: "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?auto=format&fit=crop&w=600&q=80" },
      { name: "GTR 4 Smart Watch with Alexa", basePrice: 16999, image: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80" },
      { name: "ColorFit Pro 5 AMOLED 1.85\"", basePrice: 3499, image: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["ECG & SpO2 Sensor", "100+ Sports Modes", "Always-On Retina AMOLED", "Sapphire Crystal Glass", "5 ATM Waterproof", "Bluetooth Calling"]
  },
  "cameras-drones": {
    brands: ["Sony", "Canon", "Nikon", "DJI", "GoPro", "Fujifilm", "Panasonic"],
    models: [
      { name: "Alpha 7 IV Full-Frame Mirrorless", basePrice: 209990, image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80" },
      { name: "EOS R6 Mark II 4K 60p", basePrice: 199990, image: "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=600&q=80" },
      { name: "Mini 4 Pro 4K Drone Fly More", basePrice: 94990, image: "https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=600&q=80" },
      { name: "HERO 12 Black 5.3K Action Cam", basePrice: 37990, image: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=600&q=80" },
      { name: "X-T5 Mirrorless 40MP Retro", basePrice: 149990, image: "https://images.unsplash.com/photo-1512790182412-b19e6d62bc39?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["33MP Exmor R CMOS Sensor", "4K 60p 10-bit Video", "Real-Time Eye Autofocus", "5-Axis Image Stabilization", "Omnidirectional Obstacle Sensing"]
  },
  "mens-fashion": {
    brands: ["Levi's", "Zara", "Tommy Hilfiger", "Peter England", "Van Heusen", "Allen Solly", "Nike", "Raymond"],
    models: [
      { name: "Slim Fit Casual Cotton Shirt", basePrice: 2499, image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80" },
      { name: "511 Slim Fit Stretchable Denim Jeans", basePrice: 3899, image: "https://images.unsplash.com/photo-1542272604-780c96856592?auto=format&fit=crop&w=600&q=80" },
      { name: "Formal Textured Blazer Jacket", basePrice: 6999, image: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=600&q=80" },
      { name: "Crewneck Organic Cotton T-Shirt", basePrice: 1199, image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80" },
      { name: "Biker Leather Jacket with Zipper", basePrice: 8499, image: "https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=600&q=80" },
      { name: "Pure Linen Casual Chino Trousers", basePrice: 2999, image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["100% Breathable Combed Cotton", "Tailored Ergonomic Fit", "Pre-Shrunk Fade Resistant Fabric", "Wrinkle-Free Finish", "Machine Washable"]
  },
  "womens-fashion": {
    brands: ["Zara", "H&M", "Biba", "Forever 21", "AND", "W for Woman", "Mango", "Vero Moda"],
    models: [
      { name: "Floral Tiered Midi Dress", basePrice: 3290, image: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=600&q=80" },
      { name: "Anarkali Embroidered Kurti Set", basePrice: 4599, image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80" },
      { name: "High-Waist Wide Leg Trousers", basePrice: 2490, image: "https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?auto=format&fit=crop&w=600&q=80" },
      { name: "Oversized Knit Pullover Sweater", basePrice: 2799, image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=600&q=80" },
      { name: "Satin Silk Wrap Party Top", basePrice: 1999, image: "https://images.unsplash.com/photo-1551803091-e20673f15770?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["Premium Rayon-Silk Blend", "Flattering Silhouette", "Intricate Hand Stitching", "Soft Gentle Feel", "Trendy Korean Styling"]
  },
  "footwear-sneakers": {
    brands: ["Nike", "Adidas", "Puma", "Reebok", "New Balance", "Clarks", "Woodland", "Skechers"],
    models: [
      { name: "Air Max 270 Lifestyle Running Shoes", basePrice: 12995, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80" },
      { name: "Ultraboost Light Performance Sneakers", basePrice: 14999, image: "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=600&q=80" },
      { name: "574 Core Retro Heritage Sneakers", basePrice: 8999, image: "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=600&q=80" },
      { name: "Handcrafted Leather Chelsea Boots", basePrice: 6499, image: "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?auto=format&fit=crop&w=600&q=80" },
      { name: "Max Cushioning Go Walk Slip-Ins", basePrice: 5999, image: "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["Responsive Air Cushion Sole", "Breathable Primeknit Upper", "Orthopedic Memory Foam Insole", "High Traction Grip Outsole"]
  },
  "home-kitchen": {
    brands: ["Philips", "Morphy Richards", "Prestige", "Wonderchef", "Dyson", "Nespresso", "Instant Pot"],
    models: [
      { name: "Digital Air Fryer 4.1L RapidAir", basePrice: 8995, image: "https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=600&q=80" },
      { name: "Barista Touch Espresso Machine", basePrice: 38990, image: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=600&q=80" },
      { name: "V12 Detect Slim Cordless Vacuum", basePrice: 54900, image: "https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=600&q=80" },
      { name: "Duo Plus 9-in-1 Smart Cooker 6L", basePrice: 11999, image: "https://images.unsplash.com/photo-1584990347449-3a3f5a7b63f2?auto=format&fit=crop&w=600&q=80" },
      { name: "Granite Die-Cast Non-Stick Cookware Set", basePrice: 4999, image: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["Touch Control LED Display", "90% Less Oil Consumption", "15 Bar Italian Pressure Pump", "HEPA Filtration System", "Dishwasher Safe"]
  },
  "furniture-decor": {
    brands: ["IKEA", "Urban Ladder", "Wakefit", "Pepperfry", "Nilkamal", "Sleepwell"],
    models: [
      { name: "Ergonomic High-Back Mesh Desk Chair", basePrice: 9499, image: "https://images.unsplash.com/photo-1580481077195-c22e307af1d1?auto=format&fit=crop&w=600&q=80" },
      { name: "Solid Sheesham Wood Study Table", basePrice: 12499, image: "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=600&q=80" },
      { name: "3-Seater Velvet Fabric Sectional Sofa", basePrice: 28999, image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80" },
      { name: "Minimal Nordic Floor Lamp with Dimmer", basePrice: 3499, image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80" },
      { name: "Orthopedic Memory Foam Queen Mattress", basePrice: 14999, image: "https://images.unsplash.com/photo-1631679706909-1844bbd07221?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["Solid Hardwood Frame", "Lumbar Support with 3D Armrests", "High Density Resilience Foam", "Anti-Scratch Melamine Coating"]
  },
  "beauty-grooming": {
    brands: ["L'Oreal", "Minimalist", "The Ordinary", "Philips", "Forest Essentials", "Maybelline", "Braun"],
    models: [
      { name: "Niacinamide 10% + Zinc Serum 30ml", basePrice: 599, image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80" },
      { name: "Series 9000 All-in-1 Beard Trimmer", basePrice: 4299, image: "https://images.unsplash.com/photo-1621607512214-68297480165e?auto=format&fit=crop&w=600&q=80" },
      { name: "Soundarya Radiance Luxury Face Cream", basePrice: 3950, image: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80" },
      { name: "Hydrating Hyaluronic Acid 2% + B5", basePrice: 699, image: "https://images.unsplash.com/photo-1608248597359-52e46b384f50?auto=format&fit=crop&w=600&q=80" },
      { name: "Eau de Parfum Intense Woody Amber 100ml", basePrice: 5499, image: "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["Dermatologically Tested", "Cruelty-Free & Vegan", "Self-Sharpening Titanium Blades", "Long-Lasting 24Hr Hydration"]
  },
  "groceries-gourmet": {
    brands: ["Blue Tokai", "Organic India", "Tata Sampann", "Borges", "Kellogg's", "Nutella", "Twinings"],
    models: [
      { name: "Attikan Estate Vienna Roast Coffee 500g", basePrice: 650, image: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=600&q=80" },
      { name: "Extra Virgin Cold Pressed Olive Oil 1L", basePrice: 1299, image: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80" },
      { name: "Organic Raw Wild Forest Honey 500g", basePrice: 480, image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=600&q=80" },
      { name: "Premium California Almonds & Walnuts 1kg", basePrice: 1199, image: "https://images.unsplash.com/photo-1508061252445-b956f43d15d1?auto=format&fit=crop&w=600&q=80" },
      { name: "Earl Grey Green Tea Master Selection 100 Bags", basePrice: 599, image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["100% Certified Organic", "No Added Preservatives", "Naturally Sourced Ingredients", "Aroma Sealed Packaging"]
  },
  "books-stationery": {
    brands: ["Penguin", "HarperCollins", "Moleskine", "Parker", "Faber-Castell", "Camlin"],
    models: [
      { name: "Atomic Habits by James Clear (Hardcover)", basePrice: 699, image: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=600&q=80" },
      { name: "Classic Dotted Hard Cover Journal Notebook", basePrice: 1899, image: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80" },
      { name: "Sonnet Stainless Steel Rollerball Pen", basePrice: 2490, image: "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=600&q=80" },
      { name: "The Psychology of Money by Morgan Housel", basePrice: 450, image: "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=600&q=80" },
      { name: "Polychromos Artists' Colour Pencils (Set of 36)", basePrice: 4299, image: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["Acid-Free Heavyweight Paper", "Gold Nib with Smooth Flow", "Global Bestseller Edition", "High Pigment Break-Resistant Lead"]
  },
  "sports-fitness": {
    brands: ["Decathlon", "Boldfit", "Cultsport", "Yonex", "Cosco", "Nivia", "Vector X"],
    models: [
      { name: "Rubber Hex Dumbbell Pair (10kg x 2)", basePrice: 3899, image: "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=600&q=80" },
      { name: "High-Density TPE Eco Yoga Mat 6mm", basePrice: 1299, image: "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?auto=format&fit=crop&w=600&q=80" },
      { name: "Nanoflare 1000Z Graphite Badminton Racket", basePrice: 14490, image: "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=600&q=80" },
      { name: "Anti-Burst Gym Exercise Ball with Pump", basePrice: 899, image: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=600&q=80" },
      { name: "FIFA Approved Pro Football Size 5", basePrice: 1699, image: "https://images.unsplash.com/photo-1614632537423-1e6c2e7e0aab?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["Anti-Slip Textured Grip", "Heavy Duty Solid Steel Core", "Ultra Aerodynamic Frame", "Sweat Resistant Material"]
  },
  "toys-games": {
    brands: ["LEGO", "Hasbro", "Mattel", "Hot Wheels", "Funskool", "Nerf", "Play-Doh"],
    models: [
      { name: "Icons Porsche 911 Turbo Building Set", basePrice: 13999, image: "https://images.unsplash.com/photo-1585366119957-e9730b6d0f60?auto=format&fit=crop&w=600&q=80" },
      { name: "Monopoly Deluxe Board Game Wooden Edition", basePrice: 2299, image: "https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=600&q=80" },
      { name: "Elite 2.0 Commander Motorized Blaster", basePrice: 1899, image: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=600&q=80" },
      { name: "1:14 Scale RC High Speed Off-Road Buggy", basePrice: 3499, image: "https://images.unsplash.com/photo-1594787318286-3d835c1d207f?auto=format&fit=crop&w=600&q=80" },
      { name: "Hot Wheels 20-Car Collector Gift Pack", basePrice: 2499, image: "https://images.unsplash.com/photo-1581235720704-06d3acfcb36f?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["1,458 Authentic Bricks", "Non-Toxic Child-Safe ABS Plastic", "2.4GHz Remote Control with 30m Range", "Official Licensed Merchandise"]
  },
  "bags-luggage": {
    brands: ["American Tourister", "Samsonite", "Wildcraft", "Skybags", "Safari", "Mokobara"],
    models: [
      { name: "The Transit Cabin Luggage Polycarbonate 55cm", basePrice: 6999, image: "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?auto=format&fit=crop&w=600&q=80" },
      { name: "32L Waterproof Laptop Backpack with Rain Cover", basePrice: 2299, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80" },
      { name: "Vintage Genuine Leather Duffle Weekender Bag", basePrice: 5899, image: "https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=600&q=80" },
      { name: "Anti-Theft Hard Shell Commuter Backpack", basePrice: 3499, image: "https://images.unsplash.com/photo-1577733966973-d680bffd2e80?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["TSA Approved Lock", "360-Degree Japanese Hinomoto Wheels", "Water Repellent Ballistic Nylon", "Padded 16\" Laptop Sleeve"]
  },
  "health-personal-care": {
    brands: ["Omron", "Dr Trust", "Accu-Chek", "Agere", "Beurer", "Oral-B"],
    models: [
      { name: "Automatic Digital Blood Pressure Monitor", basePrice: 2290, image: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80" },
      { name: "Deep Tissue Percussion Massage Gun with 6 Heads", basePrice: 3499, image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80" },
      { name: "Pro 3 3000 Electric Rechargeable Toothbrush", basePrice: 3199, image: "https://images.unsplash.com/photo-1559591937-e10b1a03e1e8?auto=format&fit=crop&w=600&q=80" },
      { name: "Fingertip Pulse Oximeter with OLED Display", basePrice: 999, image: "https://images.unsplash.com/photo-1584017911766-d451b3d0e843?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["Clinically Validated Precision", "IntelliSense Technology", "Rechargeable 2500mAh Li-ion Battery", "Visual Pressure Sensor"]
  },
  "automotive-accessories": {
    brands: ["70mai", "Qubo", "Bosch", "Michelin", "Portronics", "Amkette"],
    models: [
      { name: "A500S Dual Channel 2.7K Dash Cam with GPS", basePrice: 8999, image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80" },
      { name: "Portable Digital Tyre Inflator Air Compressor", basePrice: 2499, image: "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=600&q=80" },
      { name: "Fast Wireless Qi Car Charger & Auto-Clamping Mount", basePrice: 1799, image: "https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=600&q=80" },
      { name: "Aquapel High-Pressure Washer 1800W", basePrice: 7490, image: "https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=600&q=80" }
    ],
    features: ["Sony IMX335 Sensor with Night Owl Vision", "Auto Cut-Off Digital Pressure Gauge", "15W Fast Wireless Output", "Built-in Wi-Fi & Mobile App"]
  }
};

// Procedural generator to create 1,000+ realistic products
function generateProductsList(categoriesWithIds) {
  const products = [];
  const colorVariants = ["Midnight Black", "Titanium Silver", "Space Gray", "Ocean Blue", "Emerald Green", "Rose Gold", "Sunset Amber", "Arctic White"];
  const editionVariants = ["Special Edition", "Pro Plus", "Ultra Max", "Limited Edition", "Signature Series", "2026 Edition", "Carbon Series", "Express Fit"];

  for (const cat of categoriesWithIds) {
    const template = catalogTemplates[cat.slug];
    if (!template) continue;

    // Generate at least 60-70 products per category (18 * 60 = 1080 products!)
    let count = 0;
    for (const brand of template.brands) {
      for (const model of template.models) {
        for (let v = 0; v < 2; v++) {
          const color = colorVariants[(count + v) % colorVariants.length];
          const edition = editionVariants[(count * 3 + v) % editionVariants.length];
          
          const fullName = `${brand} ${model.name} (${edition}, ${color})`;
          const slug = fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
          
          // Price variation
          const priceModifier = 1 + (v * 0.08) - (count % 3 * 0.03);
          const price = Math.round(model.basePrice * priceModifier);
          const discountPct = [5, 10, 12, 15, 18, 20, 25, 30, 35, 40][(count + v) % 10];
          const discount = Math.round((price * discountPct) / 100);
          const finalPrice = price - discount;
          
          // Realistic stock and ratings
          const stock = Math.floor(Math.random() * 45) + 5; // 5 to 50
          const rating = (4.0 + (Math.random() * 0.9)).toFixed(1); // 4.0 to 4.9
          const reviewCount = Math.floor(Math.random() * 850) + 25;
          
          const featureList = template.features.join(". ");
          const description = `Experience unmatched performance with the all-new ${fullName}. Engineered with precision by ${brand}, featuring ${featureList}. Perfect for daily excellence, premium reliability, and seamless everyday comfort. Backed by official brand warranty and GET IT express delivery guarantee.`;

          products.push({
            name: fullName,
            slug,
            description,
            category_id: cat.id,
            brand,
            price,
            discount,
            final_price: finalPrice,
            image: model.image,
            stock_quantity: stock,
            rating: parseFloat(rating),
            review_count: reviewCount,
            status: 'active'
          });

          count++;
        }
      }
    }
  }

  return products;
}

module.exports = {
  categoriesData,
  catalogTemplates,
  generateProductsList
};
