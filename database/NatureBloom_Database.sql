-- =============================================================
-- NATUREBLOOM COMPLETE DATABASE
-- Import this ONE file only in phpMyAdmin.
-- Database name: plant_nursery
-- WARNING: Existing NatureBloom tables are recreated by this file.
-- =============================================================

CREATE DATABASE IF NOT EXISTS plant_nursery CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE plant_nursery;

SET FOREIGN_KEY_CHECKS=0;
DROP TABLE IF EXISTS email_logs;
DROP TABLE IF EXISTS order_status_history;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS package_items;
DROP TABLE IF EXISTS care_guides;
DROP TABLE IF EXISTS plant_images;
DROP TABLE IF EXISTS plant_packages;
DROP TABLE IF EXISTS plants;
DROP TABLE IF EXISTS blog_posts;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS=1;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(30),
  address VARCHAR(255),
  city VARCHAR(100),
  role ENUM('admin','customer','delivery') DEFAULT 'customer',
  delivery_status ENUM('available','busy','offline') DEFAULT 'offline',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


CREATE TABLE email_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  recipient_email VARCHAR(150),
  subject VARCHAR(255),
  body LONGTEXT,
  status VARCHAR(40) DEFAULT 'demo_saved',
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE plants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  scientific_name VARCHAR(150),
  price DECIMAL(10,2) NOT NULL,
  discount_price DECIMAL(10,2),
  stock INT DEFAULT 0,
  image_url TEXT,
  video_url TEXT,
  description TEXT,
  care_summary TEXT,
  sunlight VARCHAR(100),
  watering VARCHAR(100),
  soil VARCHAR(120),
  humidity VARCHAR(100),
  difficulty VARCHAR(50),
  status ENUM('active','inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE plant_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  plant_id INT NOT NULL,
  image_url TEXT NOT NULL,
  FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE care_guides (
  id INT AUTO_INCREMENT PRIMARY KEY,
  plant_id INT NOT NULL,
  title VARCHAR(180) NOT NULL,
  guide_text TEXT,
  watering TEXT,
  sunlight TEXT,
  fertilizer TEXT,
  pruning TEXT,
  common_problems TEXT,
  video_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE plant_packages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  subtitle VARCHAR(180),
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2),
  discount_percent INT DEFAULT 0,
  image_url TEXT,
  video_url TEXT,
  stock INT DEFAULT 0,
  status ENUM('active','inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE package_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  package_id INT NOT NULL,
  plant_id INT NOT NULL,
  quantity INT DEFAULT 1,
  FOREIGN KEY (package_id) REFERENCES plant_packages(id) ON DELETE CASCADE,
  FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE blog_posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  excerpt TEXT,
  content LONGTEXT,
  image_url TEXT,
  author VARCHAR(100),
  status ENUM('draft','published') DEFAULT 'published',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(60) NOT NULL UNIQUE,
  user_id INT,
  delivery_user_id INT DEFAULT NULL,
  customer_name VARCHAR(120),
  email VARCHAR(150),
  phone VARCHAR(30),
  address VARCHAR(255),
  city VARCHAR(100),
  subtotal DECIMAL(10,2) DEFAULT 0,
  delivery_fee DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(10,2) DEFAULT 0,
  payment_method VARCHAR(80) DEFAULT 'Cash on Delivery',
  payment_status ENUM('Pending','Paid','Pay on Delivery','Failed') DEFAULT 'Pending',
  payment_reference VARCHAR(100) DEFAULT NULL,
  payment_paid_at DATETIME DEFAULT NULL,
  status ENUM('Pending','Payment Confirmed','Processing','Ready for Delivery','Out for Delivery','Delivered','Cancelled') DEFAULT 'Pending',
  customer_notes TEXT DEFAULT NULL,
  delivery_notes TEXT DEFAULT NULL,
  estimated_delivery DATE DEFAULT NULL,
  delivery_assigned_at DATETIME DEFAULT NULL,
  picked_up_at DATETIME DEFAULT NULL,
  delivered_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (delivery_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  item_type ENUM('plant','package') NOT NULL,
  item_id INT NOT NULL,
  name VARCHAR(160),
  price DECIMAL(10,2),
  quantity INT DEFAULT 1,
  image_url TEXT,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE order_status_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  status VARCHAR(60) NOT NULL,
  note TEXT DEFAULT NULL,
  changed_by_user_id INT DEFAULT NULL,
  changed_by_role ENUM('customer','admin','delivery','system') DEFAULT 'system',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_order_status_history_order (order_id, created_at)
) ENGINE=InnoDB;

INSERT INTO users (full_name, email, password, phone, address, city, role, delivery_status) VALUES
('NatureBloom Admin', 'admin@naturebloom.lk', 'admin123', '0771234567', 'NatureBloom Plant Nursery, Kurunegala', 'Kurunegala', 'admin', 'offline'),
('Demo Customer', 'customer@naturebloom.lk', 'user123', '0712223333', 'No 25, Lake Road', 'Kandy', 'customer', 'offline'),
('Demo Delivery Rider', 'delivery@naturebloom.lk', 'delivery123', '0775558899', 'NatureBloom Delivery Unit', 'Kurunegala', 'delivery', 'available'),
('Colombo Delivery Rider', 'rider2@naturebloom.lk', 'delivery123', '0764447788', 'NatureBloom Delivery Unit', 'Colombo', 'delivery', 'offline');

INSERT INTO categories (name, slug, description, image_url) VALUES
('Indoor Plants', 'indoor-plants', 'Beautiful air-purifying plants for rooms, offices and apartments.', '/images/categories/indoor-plants.jpg'),
('Flowering Plants', 'flowering-plants', 'Colorful flowering plants for balconies and gardens.', '/images/categories/flowering-plants.jpg'),
('Succulents', 'succulents', 'Low maintenance succulents and cactus plants.', '/images/categories/succulents.jpg'),
('Outdoor Plants', 'outdoor-plants', 'Strong outdoor plants for home gardens and landscaping.', '/images/categories/outdoor-plants.jpg');

INSERT INTO plants (category_id, name, slug, scientific_name, price, discount_price, stock, image_url, video_url, description, care_summary, sunlight, watering, soil, humidity, difficulty) VALUES
(1, 'Monstera Deliciosa', 'monstera-deliciosa', 'Monstera deliciosa', 2800, 2490, 25, '/images/plants/monstera-deliciosa.svg', 'https://videos.pexels.com/video-files/3129671/3129671-hd_1920_1080_30fps.mp4', 'A tropical indoor plant with large split leaves. Perfect for modern living rooms and office corners.', 'Keep in bright indirect light. Water when top soil feels dry.', 'Bright indirect light', 'Twice per week', 'Well-draining potting mix', 'Medium to high', 'Easy'),
(1, 'Snake Plant', 'snake-plant', 'Sansevieria trifasciata', 1800, 1590, 40, '/images/plants/snake-plant.svg', 'https://videos.pexels.com/video-files/4434242/4434242-hd_1920_1080_30fps.mp4', 'A hardy air-purifying plant that can survive low light and low water conditions.', 'Water lightly and avoid overwatering.', 'Low to bright light', 'Once per week', 'Sandy well-drained soil', 'Low to medium', 'Very Easy'),
(1, 'Peace Lily', 'peace-lily', 'Spathiphyllum', 2200, NULL, 18, '/images/plants/peace-lily.svg', 'https://videos.pexels.com/video-files/2796078/2796078-hd_1920_1080_30fps.mp4', 'Elegant indoor flowering plant with white blooms and glossy green leaves.', 'Keep soil slightly moist and place away from harsh direct sun.', 'Medium indirect light', 'Two to three times per week', 'Moist rich soil', 'High', 'Medium'),
(2, 'Hibiscus Plant', 'hibiscus-plant', 'Hibiscus rosa-sinensis', 1500, 1290, 30, '/images/plants/hibiscus-plant.svg', 'https://videos.pexels.com/video-files/1966695/1966695-hd_1280_720_25fps.mp4', 'A bright flowering plant loved in Sri Lankan home gardens.', 'Needs direct sunlight and regular watering.', 'Full sun', 'Daily', 'Rich garden soil', 'Medium', 'Easy'),
(2, 'Bougainvillea', 'bougainvillea', 'Bougainvillea glabra', 2000, 1790, 22, '/images/plants/bougainvillea.svg', 'https://videos.pexels.com/video-files/1966695/1966695-hd_1280_720_25fps.mp4', 'A colorful outdoor flowering plant ideal for walls, gates and pots.', 'Give full sunlight and prune after flowering.', 'Full sun', 'Every 2 days', 'Sandy garden soil', 'Low', 'Easy'),
(3, 'Echeveria Succulent', 'echeveria-succulent', 'Echeveria elegans', 950, 790, 60, '/images/plants/echeveria-succulent.svg', 'https://videos.pexels.com/video-files/4506621/4506621-hd_1920_1080_25fps.mp4', 'A small rosette succulent for desks, shelves and gifts.', 'Needs bright light and very little water.', 'Bright light', 'Once in 10 days', 'Cactus soil mix', 'Low', 'Very Easy'),
(3, 'Golden Barrel Cactus', 'golden-barrel-cactus', 'Echinocactus grusonii', 1200, NULL, 35, '/images/plants/golden-barrel-cactus.svg', 'https://videos.pexels.com/video-files/4506621/4506621-hd_1920_1080_25fps.mp4', 'A decorative cactus with a bold round shape and golden spines.', 'Place near sunlight and keep dry between watering.', 'Direct bright light', 'Once in 2 weeks', 'Cactus soil', 'Low', 'Very Easy'),
(4, 'Areca Palm', 'areca-palm', 'Dypsis lutescens', 3500, 3190, 15, '/images/plants/areca-palm.svg', 'https://videos.pexels.com/video-files/854058/854058-hd_1280_720_25fps.mp4', 'A graceful palm for outdoor patios and indoor bright corners.', 'Water regularly and keep in filtered sunlight.', 'Filtered bright light', 'Two times per week', 'Rich well-drained soil', 'Medium', 'Medium');


INSERT INTO plant_images (plant_id, image_url) VALUES
(1, '/images/plants/monstera-deliciosa.svg'),
(1, '/images/plants/monstera-deliciosa-2.svg'),
(2, '/images/plants/snake-plant.svg'),
(2, '/images/plants/snake-plant-2.svg'),
(3, '/images/plants/peace-lily.svg'),
(3, '/images/plants/peace-lily-2.svg'),
(4, '/images/plants/hibiscus-plant.svg'),
(4, '/images/plants/hibiscus-plant-2.svg'),
(5, '/images/plants/bougainvillea.svg'),
(5, '/images/plants/bougainvillea-2.svg'),
(6, '/images/plants/echeveria-succulent.svg'),
(6, '/images/plants/echeveria-succulent-2.svg'),
(7, '/images/plants/golden-barrel-cactus.svg'),
(7, '/images/plants/golden-barrel-cactus-2.svg'),
(8, '/images/plants/areca-palm.svg'),
(8, '/images/plants/areca-palm-2.svg');

INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) VALUES
(1, 'Monstera Complete Care Guide', 'Monstera grows best in warm indoor places. Use a moss pole for support and wipe leaves weekly.', 'Water when the top 2 inches of soil are dry.', 'Keep in bright indirect sunlight.', 'Use liquid fertilizer once a month.', 'Remove yellow leaves and trim long aerial roots if needed.', 'Yellow leaves usually mean overwatering. Brown edges mean dry air.', 'https://videos.pexels.com/video-files/854058/854058-hd_1280_720_25fps.mp4'),
(2, 'Snake Plant Care Guide', 'Snake plant is one of the easiest houseplants for beginners and busy students.', 'Water lightly and never let the pot sit in water.', 'Can grow in low light but looks best in medium light.', 'Fertilize once every two months.', 'Cut damaged leaves close to the soil.', 'Soft leaves are caused by overwatering.', 'https://videos.pexels.com/video-files/4434242/4434242-hd_1920_1080_30fps.mp4'),
(3, 'Peace Lily Care Guide', 'Peace lily gives a clean look to bedrooms and offices. It needs moisture and soft light.', 'Keep soil slightly moist.', 'Avoid direct harsh sun.', 'Feed every six weeks during growing season.', 'Cut old flowers at the base.', 'Drooping means it needs water; yellow leaves may mean too much light.', 'https://videos.pexels.com/video-files/2796078/2796078-hd_1920_1080_30fps.mp4'),
(6, 'Succulent Care Guide', 'Succulents are good for desks and gifts. Use small pots with drainage holes.', 'Water only when soil is fully dry.', 'Keep near a bright window.', 'Very light fertilizer every two months.', 'Remove dry lower leaves.', 'Rotting happens when water stays in the soil.', 'https://videos.pexels.com/video-files/4506621/4506621-hd_1920_1080_25fps.mp4');

INSERT INTO plant_packages (name, subtitle, description, price, original_price, discount_percent, image_url, video_url, stock) VALUES
('Starter Indoor Green Pack', '3 easy indoor plants for beginners', 'Includes Monstera, Snake Plant and Peace Lily. Perfect for living room, office table and bedroom.', 5990, 6800, 12, '/images/packages/starter-indoor-green-pack.svg', 'https://videos.pexels.com/video-files/3129671/3129671-hd_1920_1080_30fps.mp4', 20),
('Balcony Flower Pack', 'Colorful flowering plants for home balcony', 'Includes Hibiscus and Bougainvillea with care guide. Adds bright Sri Lankan garden colors.', 2990, 3500, 15, '/images/packages/balcony-flower-pack.svg', 'https://videos.pexels.com/video-files/1966695/1966695-hd_1280_720_25fps.mp4', 18),
('Mini Desk Succulent Pack', '4 mini plants for study table and gifts', 'Includes Echeveria and cactus selections with low-maintenance care instructions.', 2690, 3200, 16, '/images/packages/mini-desk-succulent-pack.svg', 'https://videos.pexels.com/video-files/4506621/4506621-hd_1920_1080_25fps.mp4', 30);

INSERT INTO package_items (package_id, plant_id, quantity) VALUES
(1, 1, 1), (1, 2, 1), (1, 3, 1),
(2, 4, 1), (2, 5, 1),
(3, 6, 2), (3, 7, 2);

INSERT INTO blog_posts (title, slug, excerpt, content, image_url, author, status) VALUES
('Best Indoor Plants for Sri Lankan Homes', 'best-indoor-plants-sri-lankan-homes', 'A simple guide to choosing indoor plants that grow well in warm Sri Lankan weather.', 'Indoor plants can make your home fresh, calm and beautiful. Monstera, Snake Plant, Peace Lily and Areca Palm are good choices for Sri Lankan homes. Select plants according to light level, room space and your time for watering. For beginners, Snake Plant is the easiest choice because it survives low light and needs less water.', '/images/categories/indoor-plants.jpg', 'NatureBloom Team', 'published'),
('How to Start a Balcony Garden', 'how-to-start-balcony-garden', 'Create a small green balcony using flowering plants and herbs.', 'A balcony garden can be created with pots, good soil, sunlight and regular watering. Choose Bougainvillea and Hibiscus for color. Use light pots, check drainage holes, and keep plants where they get morning sunlight. Add plant stands to save space.', '/images/categories/flowering-plants.jpg', 'NatureBloom Team', 'published'),
('Common Plant Care Mistakes', 'common-plant-care-mistakes', 'Avoid these common mistakes when caring for indoor and outdoor plants.', 'The most common mistake is overwatering. Always check soil before watering. Another mistake is placing shade-loving plants in direct sun. Check plant care labels before choosing a place. Use clean pots and good quality soil for healthy growth.', '/images/packages/air-purifier-office-pack.svg', 'NatureBloom Team', 'published');

INSERT INTO orders (order_code, user_id, delivery_user_id, customer_name, email, phone, address, city, subtotal, delivery_fee, total, payment_method, payment_status, payment_reference, status, customer_notes, delivery_assigned_at) VALUES
('NB-DEMO-1001', 2, NULL, 'Demo Customer', 'customer@naturebloom.lk', '0712223333', 'No 25, Lake Road', 'Kandy', 2490, 450, 2940, 'Cash on Delivery', 'Pay on Delivery', NULL, 'Ready for Delivery', 'Please call before delivery.', NULL);
INSERT INTO order_items (order_id, item_type, item_id, name, price, quantity, image_url) VALUES
(1, 'plant', 1, 'Monstera Deliciosa', 2490, 1, '/images/plants/monstera-deliciosa.svg');
INSERT INTO order_status_history (order_id, status, note, changed_by_user_id, changed_by_role) VALUES
(1, 'Ready for Delivery', 'Demo order prepared and ready for rider acceptance.', 1, 'admin');

-- Extra sample plants and package for final version
INSERT INTO plants (category_id, name, slug, scientific_name, price, discount_price, stock, image_url, video_url, description, care_summary, sunlight, watering, soil, humidity, difficulty) VALUES
(1, 'ZZ Plant', 'zz-plant', 'Zamioculcas zamiifolia', 2600, 2290, 28, '/images/plants/zz-plant.svg', 'https://videos.pexels.com/video-files/4506619/4506619-hd_1920_1080_25fps.mp4', 'A glossy low-maintenance indoor plant suitable for offices and bedrooms.', 'Very easy care. Do not water too often.', 'Low to medium light', 'Once in 10 days', 'Well-draining indoor potting mix', 'Low to medium', 'Very Easy'),
(2, 'Anthurium Red', 'anthurium-red', 'Anthurium andraeanum', 3200, 2890, 16, '/images/plants/anthurium-red.svg', 'https://videos.pexels.com/video-files/2796078/2796078-hd_1920_1080_30fps.mp4', 'A premium flowering indoor plant with red heart-shaped blooms.', 'Keep moist and avoid harsh direct sunlight.', 'Bright indirect light', 'Two times per week', 'Rich loose soil', 'High', 'Medium'),
(4, 'Rubber Plant', 'rubber-plant', 'Ficus elastica', 3400, 2990, 20, '/images/plants/rubber-plant.svg', 'https://videos.pexels.com/video-files/3129671/3129671-hd_1920_1080_30fps.mp4', 'A bold decorative foliage plant for bright rooms and patios.', 'Clean leaves and water when top soil is dry.', 'Bright filtered light', 'Once per week', 'Moist well-draining soil', 'Medium', 'Easy'),
(3, 'Aloe Vera', 'aloe-vera', 'Aloe barbadensis miller', 1400, 1190, 45, '/images/plants/aloe-vera.svg', 'https://videos.pexels.com/video-files/4506621/4506621-hd_1920_1080_25fps.mp4', 'A useful succulent plant for sunny balconies and kitchen windows.', 'Needs sunlight and very less water.', 'Bright direct light', 'Once in 10 days', 'Cactus soil mix', 'Low', 'Very Easy');

INSERT INTO plant_images (plant_id, image_url) VALUES
(9, '/images/plants/zz-plant.svg'),
(9, '/images/plants/zz-plant-2.svg'),
(10, '/images/plants/anthurium-red.svg'),
(10, '/images/plants/anthurium-red-2.svg'),
(11, '/images/plants/rubber-plant.svg'),
(11, '/images/plants/rubber-plant-2.svg'),
(12, '/images/plants/aloe-vera.svg'),
(12, '/images/plants/aloe-vera-2.svg');

INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) VALUES
(9, 'ZZ Plant Care Guide', 'ZZ plant is perfect for busy customers because it can handle low light and missed watering.', 'Water once in 10 days only when soil is dry.', 'Low to medium indirect light.', 'Use a mild fertilizer once every two months.', 'Remove yellow leaves only.', 'Yellow leaves usually mean overwatering.', 'https://videos.pexels.com/video-files/4506619/4506619-hd_1920_1080_25fps.mp4'),
(10, 'Anthurium Flower Care Guide', 'Anthurium needs humidity and soft light to produce bright flowers.', 'Keep soil lightly moist.', 'Bright indirect light.', 'Feed monthly during flowering season.', 'Cut old flowers at the base.', 'Brown tips can happen from dry air.', 'https://videos.pexels.com/video-files/2796078/2796078-hd_1920_1080_30fps.mp4'),
(12, 'Aloe Vera Care Guide', 'Aloe vera grows best in sunny places and dry soil.', 'Water only after soil dries fully.', 'Direct bright sunlight.', 'Very little fertilizer is enough.', 'Remove dried outer leaves.', 'Root rot happens from too much water.', 'https://videos.pexels.com/video-files/4506621/4506621-hd_1920_1080_25fps.mp4');

INSERT INTO plant_packages (name, subtitle, description, price, original_price, discount_percent, image_url, video_url, stock) VALUES
('Air Purifier Office Pack', '4 low-care plants for office tables and rooms', 'Includes Snake Plant, ZZ Plant, Rubber Plant and Aloe Vera. Designed for customers who want clean green spaces with easy care.', 6990, 8200, 15, '/images/packages/air-purifier-office-pack.svg', 'https://videos.pexels.com/video-files/3129671/3129671-hd_1920_1080_30fps.mp4', 14);

INSERT INTO package_items (package_id, plant_id, quantity) VALUES
(4, 2, 1), (4, 9, 1), (4, 11, 1), (4, 12, 1);

-- Plant, package and care-guide media use matching local illustrations and relevant demo videos.

-- ============================================================
-- VERIFIED REAL PLANT MEDIA (Wikimedia Commons + YouTube)
-- This final block replaces the original placeholder SVG/video URLs.
-- See IMAGE_CREDITS.md for photo attribution and source pages.
-- ============================================================
UPDATE plants SET scientific_name='Monstera deliciosa', image_url='/images/categories/indoor-plants.jpg', video_url='https://www.youtube.com/watch?v=9aTlumr4rTc', description='A tropical indoor plant with large split leaves. Perfect for modern living rooms and office corners.', care_summary='Keep in bright indirect light. Water when the top layer of soil feels dry.', sunlight='Bright indirect light', watering='Twice per week', soil='Well-draining potting mix', humidity='Medium to high', difficulty='Easy' WHERE slug='monstera-deliciosa';
UPDATE plants SET scientific_name='Dracaena trifasciata', image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/Snake%20plant.jpg?width=1200', video_url='https://www.youtube.com/watch?v=_btLlX7UzH8', description='A hardy air-purifying plant that tolerates low light and infrequent watering.', care_summary='Let the soil dry between watering and never leave the pot standing in water.', sunlight='Low to bright indirect light', watering='Once per week or when dry', soil='Sandy well-drained soil', humidity='Low to medium', difficulty='Very Easy' WHERE slug='snake-plant';
UPDATE plants SET scientific_name='Spathiphyllum', image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/Peace%20Lilies%20%28418535039%29.jpg?width=1200', video_url='https://www.youtube.com/watch?v=F7jG8CzAvBc', description='An elegant indoor flowering plant with white blooms and glossy green leaves.', care_summary='Keep the soil lightly moist and protect the leaves from harsh direct sunlight.', sunlight='Medium indirect light', watering='Two to three times per week', soil='Moist rich soil with drainage', humidity='High', difficulty='Medium' WHERE slug='peace-lily';
UPDATE plants SET scientific_name='Hibiscus rosa-sinensis', image_url='/images/categories/flowering-plants.jpg', video_url='https://www.youtube.com/watch?v=9SwDXpnw4zU', description='A bright tropical flowering plant widely grown in Sri Lankan home gardens.', care_summary='Give several hours of sunlight, water regularly and feed during the flowering season.', sunlight='Full sun to bright light', watering='Daily in hot weather', soil='Rich well-drained garden soil', humidity='Medium', difficulty='Easy' WHERE slug='hibiscus-plant';
UPDATE plants SET scientific_name='Bougainvillea glabra', image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/Bougainvillea%20glabra%20blossom%20-%20Thailand%202.jpg?width=1200', video_url='https://www.youtube.com/watch?v=igMVBn61MDw', description='A colorful outdoor flowering climber suitable for sunny walls, gates, balconies and large pots.', care_summary='Place in full sun, avoid constantly wet soil and prune after flowering.', sunlight='Full sun', watering='Every two days or when dry', soil='Sandy well-drained garden soil', humidity='Low to medium', difficulty='Easy' WHERE slug='bougainvillea';
UPDATE plants SET scientific_name='Echeveria elegans', image_url='/images/categories/succulents.jpg', video_url='https://www.youtube.com/watch?v=xWM__ZHaPJ8', description='A compact rosette succulent that is ideal for desks, shelves, gifts and small sunny spaces.', care_summary='Provide bright light and water only after the potting mix has dried completely.', sunlight='Bright light or gentle morning sun', watering='Once in 10 days or when dry', soil='Fast-draining cactus and succulent mix', humidity='Low', difficulty='Very Easy' WHERE slug='echeveria-succulent';
UPDATE plants SET scientific_name='Echinocactus grusonii', image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/Golden%20Barrel%20Cactus%20Echinocactus%20grusonii.jpg?width=1200', video_url='https://www.youtube.com/watch?v=WR9D2IvDls8', description='A round golden-spined cactus that makes a bold feature in sunny patios, balconies and dry gardens.', care_summary='Keep in strong light and water deeply only when the soil is fully dry.', sunlight='Full sun to very bright light', watering='Every two to three weeks', soil='Very fast-draining cactus mix', humidity='Low', difficulty='Easy' WHERE slug='golden-barrel-cactus';
UPDATE plants SET scientific_name='Dypsis lutescens', image_url='/images/categories/outdoor-plants.jpg', video_url='https://www.youtube.com/watch?v=J6Vqbkzkpvk', description='A graceful palm with arching green fronds for bright indoor spaces, shaded patios and entrances.', care_summary='Keep in bright filtered light, water evenly and provide good humidity.', sunlight='Bright filtered light', watering='Two times per week', soil='Rich well-drained soil', humidity='Medium to high', difficulty='Medium' WHERE slug='areca-palm';
UPDATE plants SET scientific_name='Zamioculcas zamiifolia', image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/ZZ%20Plant%20%28Zamioculcas%20zamiifolia%29%201.jpg?width=1200', video_url='https://www.youtube.com/watch?v=306k4UOoCdg', description='A glossy low-maintenance indoor plant suitable for offices, bedrooms and customers with limited care time.', care_summary='Allow the soil to dry well before watering and keep it away from constantly wet conditions.', sunlight='Low to medium indirect light', watering='Once in 10 to 14 days', soil='Well-draining indoor potting mix', humidity='Low to medium', difficulty='Very Easy' WHERE slug='zz-plant';
UPDATE plants SET scientific_name='Anthurium andraeanum', image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/Red%20anthurium%20flowers.jpeg?width=1200', video_url='https://www.youtube.com/watch?v=ieW_R_8ZjII', description='A premium tropical indoor plant with glossy foliage and striking red heart-shaped flower spathes.', care_summary='Provide bright indirect light, airy soil and steady but not excessive moisture.', sunlight='Bright indirect light', watering='Two times per week or when topsoil dries', soil='Rich loose aroid mix', humidity='High', difficulty='Medium' WHERE slug='anthurium-red';
UPDATE plants SET scientific_name='Ficus elastica', image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/Rubber%20Plant%20%28Ficus%20elastica%20%27Robusta%27%29%202.jpg?width=1200', video_url='https://www.youtube.com/watch?v=Ytkq6UnQgOo', description='A bold decorative foliage plant with broad glossy leaves for bright rooms, verandas and sheltered patios.', care_summary='Give bright filtered light, wipe the leaves and water when the upper soil becomes dry.', sunlight='Bright filtered light', watering='Once per week or when topsoil dries', soil='Moist well-draining soil', humidity='Medium', difficulty='Easy' WHERE slug='rubber-plant';
UPDATE plants SET scientific_name='Aloe barbadensis miller', image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/Aloe%20Vera.jpg?width=1200', video_url='https://www.youtube.com/watch?v=iVFE4MWzyCg', description='A useful architectural succulent for sunny balconies, kitchen windows and easy-care home collections.', care_summary='Use fast-draining soil, provide bright light and water only after the soil has dried fully.', sunlight='Bright light with gentle direct sun', watering='Once in 10 to 14 days', soil='Fast-draining cactus soil mix', humidity='Low', difficulty='Very Easy' WHERE slug='aloe-vera';

DELETE FROM plant_images;
INSERT INTO plant_images (plant_id, image_url) SELECT id, '/images/categories/indoor-plants.jpg' FROM plants WHERE slug='monstera-deliciosa';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Monstera%20deliciosa%20Leaf%202700px.jpg?width=1200' FROM plants WHERE slug='monstera-deliciosa';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Snake%20plant.jpg?width=1200' FROM plants WHERE slug='snake-plant';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Sansevieria%20trifasciata%20-%20Jardin%20d%27%C3%89den%202.jpg?width=1200' FROM plants WHERE slug='snake-plant';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Peace%20Lilies%20%28418535039%29.jpg?width=1200' FROM plants WHERE slug='peace-lily';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Peace%20lily%20-%202.jpg?width=1200' FROM plants WHERE slug='peace-lily';
INSERT INTO plant_images (plant_id, image_url) SELECT id, '/images/categories/flowering-plants.jpg' FROM plants WHERE slug='hibiscus-plant';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Red%20and%20white%20hibiscus%20rosa-sinensis%20flower.jpg?width=1200' FROM plants WHERE slug='hibiscus-plant';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Bougainvillea%20glabra%20blossom%20-%20Thailand%202.jpg?width=1200' FROM plants WHERE slug='bougainvillea';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Bougainvillea%20glabra%20at%20Kadavoor.jpg?width=1200' FROM plants WHERE slug='bougainvillea';
INSERT INTO plant_images (plant_id, image_url) SELECT id, '/images/categories/succulents.jpg' FROM plants WHERE slug='echeveria-succulent';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Echeveria%20elegans%20-%201.jpg?width=1200' FROM plants WHERE slug='echeveria-succulent';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Golden%20Barrel%20Cactus%20Echinocactus%20grusonii.jpg?width=1200' FROM plants WHERE slug='golden-barrel-cactus';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Huntington%20Gardens%2018%20-%20Echinocactus%20grusonii.jpg?width=1200' FROM plants WHERE slug='golden-barrel-cactus';
INSERT INTO plant_images (plant_id, image_url) SELECT id, '/images/categories/outdoor-plants.jpg' FROM plants WHERE slug='areca-palm';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Areca%20palm%202.jpg?width=1200' FROM plants WHERE slug='areca-palm';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/ZZ%20Plant%20%28Zamioculcas%20zamiifolia%29%201.jpg?width=1200' FROM plants WHERE slug='zz-plant';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/ZZ%20Plant%20%28Zamioculcas%20zamiifolia%29%202.jpg?width=1200' FROM plants WHERE slug='zz-plant';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Red%20anthurium%20flowers.jpeg?width=1200' FROM plants WHERE slug='anthurium-red';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Red%20anthurium.jpeg?width=1200' FROM plants WHERE slug='anthurium-red';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Rubber%20Plant%20%28Ficus%20elastica%20%27Robusta%27%29%202.jpg?width=1200' FROM plants WHERE slug='rubber-plant';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Rubber%20Plant%20%28Ficus%20elastica%20%27Robusta%27%29%201.jpg?width=1200' FROM plants WHERE slug='rubber-plant';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Aloe%20Vera.jpg?width=1200' FROM plants WHERE slug='aloe-vera';
INSERT INTO plant_images (plant_id, image_url) SELECT id, 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Aloe%20Vera%20plant.jpg?width=1200' FROM plants WHERE slug='aloe-vera';

DELETE FROM care_guides;
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'Monstera Complete Care Guide', 'Monstera grows best in a warm, bright indoor location. Give it a moss pole for support and wipe the large leaves regularly.', 'Twice per week', 'Bright indirect light', 'Use balanced liquid fertilizer once a month during active growth.', 'Remove yellow or damaged leaves and trim untidy aerial roots when needed.', 'Yellow leaves usually indicate overwatering. Brown edges can indicate dry air or inconsistent watering.', 'https://www.youtube.com/watch?v=9aTlumr4rTc' FROM plants WHERE slug='monstera-deliciosa';
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'Snake Plant Care Guide', 'Snake plant is an excellent beginner houseplant. It stores water in its leaves and prefers being slightly dry rather than constantly wet.', 'Once per week or when dry', 'Low to bright indirect light', 'Feed lightly once every two months during the growing season.', 'Cut damaged leaves cleanly at soil level.', 'Soft or yellow leaves are commonly caused by overwatering and poor drainage.', 'https://www.youtube.com/watch?v=_btLlX7UzH8' FROM plants WHERE slug='snake-plant';
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'Peace Lily Care Guide', 'Peace lily prefers soft filtered light, steady moisture and moderate humidity. Remove faded flowers to keep the plant tidy.', 'Two to three times per week', 'Medium indirect light', 'Use diluted flowering-plant fertilizer every six weeks.', 'Cut old flower stems and yellow leaves at the base.', 'Drooping usually means the plant is thirsty. Yellow leaves may result from excess water or harsh sunlight.', 'https://www.youtube.com/watch?v=F7jG8CzAvBc' FROM plants WHERE slug='peace-lily';
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'Hibiscus Plant Care Guide', 'Hibiscus produces the most flowers in a sunny place with regular watering and nutritious, freely draining soil.', 'Daily in hot weather', 'Full sun to bright light', 'Use a potassium-rich flowering fertilizer every two to four weeks.', 'Prune lightly after flowering to encourage fresh branching.', 'Bud drop can be caused by sudden dryness, pests or stress. Check regularly for aphids and mealybugs.', 'https://www.youtube.com/watch?v=9SwDXpnw4zU' FROM plants WHERE slug='hibiscus-plant';
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'Bougainvillea Care Guide', 'Bougainvillea needs strong sunlight and good drainage to produce colorful bracts. Slightly dry conditions between watering support flowering.', 'Every two days or when dry', 'Full sun', 'Use a low-nitrogen flowering fertilizer monthly.', 'Trim long shoots after a flowering cycle and train branches onto a support.', 'Too much shade or nitrogen can reduce flowering. Overwatering may cause root problems.', 'https://www.youtube.com/watch?v=igMVBn61MDw' FROM plants WHERE slug='bougainvillea';
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'Echeveria Succulent Care Guide', 'Echeveria keeps its compact rosette shape in bright light. Always use a pot with drainage and avoid leaving water inside the rosette.', 'Once in 10 days or when dry', 'Bright light or gentle morning sun', 'Apply a very weak succulent fertilizer every two months in active growth.', 'Remove dry lower leaves and faded flower stalks.', 'Soft translucent leaves and stem rot usually indicate excess water or poor drainage.', 'https://www.youtube.com/watch?v=xWM__ZHaPJ8' FROM plants WHERE slug='echeveria-succulent';
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'Golden Barrel Cactus Care Guide', 'Golden barrel cactus needs strong light, excellent drainage and careful watering. Rotate a potted plant occasionally for even growth.', 'Every two to three weeks', 'Full sun to very bright light', 'Use diluted cactus fertilizer once in spring and once in the main growing season.', 'Pruning is not normally required; remove only dead or damaged material with protective gloves.', 'A soft base or discoloration often indicates excess moisture. Protect the plant from prolonged heavy rain.', 'https://www.youtube.com/watch?v=WR9D2IvDls8' FROM plants WHERE slug='golden-barrel-cactus';
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'Areca Palm Care Guide', 'Areca palm grows best with bright filtered light, evenly moist soil and space for its arching fronds. Avoid cold drafts and waterlogged soil.', 'Two times per week', 'Bright filtered light', 'Feed monthly with a palm or balanced fertilizer during active growth.', 'Remove only completely brown fronds at the base; avoid cutting healthy green tips unnecessarily.', 'Brown tips can result from dry air, mineral buildup or inconsistent watering. Yellowing may indicate excess water.', 'https://www.youtube.com/watch?v=J6Vqbkzkpvk' FROM plants WHERE slug='areca-palm';
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'ZZ Plant Complete Care Guide', 'ZZ plant stores water in thick underground rhizomes, making it tolerant of missed watering. Bright indirect light supports the best growth.', 'Once in 10 to 14 days', 'Low to medium indirect light', 'Use a mild balanced fertilizer once every two months during active growth.', 'Remove yellow or damaged stems cleanly at soil level.', 'Yellow leaves and soft stems usually indicate too much water. Slow growth is normal in low light.', 'https://www.youtube.com/watch?v=306k4UOoCdg' FROM plants WHERE slug='zz-plant';
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'Anthurium Red Care Guide', 'Anthurium flowers best in bright indirect light, warm conditions and an airy potting mix. Keep the roots moist but never waterlogged.', 'Two times per week or when topsoil dries', 'Bright indirect light', 'Feed monthly with a diluted flowering-houseplant fertilizer.', 'Cut faded flowers and damaged leaves at the base using clean scissors.', 'Brown tips can indicate dry air or salt buildup. Yellow leaves often indicate excess water or insufficient drainage.', 'https://www.youtube.com/watch?v=ieW_R_8ZjII' FROM plants WHERE slug='anthurium-red';
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'Rubber Plant Care Guide', 'Rubber plant develops its best leaves in bright indirect light. Turn the pot regularly and wipe dust from the broad leaves.', 'Once per week or when topsoil dries', 'Bright filtered light', 'Use balanced liquid fertilizer monthly during the growing season.', 'Prune above a leaf node to control height and encourage branching. Wear gloves because the sap can irritate skin.', 'Leaf drop can follow sudden changes, cold drafts or overwatering. Brown patches may result from harsh direct sun.', 'https://www.youtube.com/watch?v=Ytkq6UnQgOo' FROM plants WHERE slug='rubber-plant';
INSERT INTO care_guides (plant_id, title, guide_text, watering, sunlight, fertilizer, pruning, common_problems, video_url) SELECT id, 'Aloe Vera Care Guide', 'Aloe vera prefers a terracotta pot with drainage, bright light and deep but infrequent watering. Keep water out of the central crown.', 'Once in 10 to 14 days', 'Bright light with gentle direct sun', 'Use a weak succulent fertilizer once or twice during the growing season.', 'Remove dry outer leaves with a clean knife and separate healthy offsets when repotting.', 'Mushy leaves or a soft base indicate overwatering. Pale stretched growth usually means insufficient light.', 'https://www.youtube.com/watch?v=iVFE4MWzyCg' FROM plants WHERE slug='aloe-vera';

UPDATE plant_packages SET image_url='/images/categories/indoor-plants.jpg', video_url='https://www.youtube.com/watch?v=CFoV5-yCfi0' WHERE name='Starter Indoor Green Pack';
UPDATE plant_packages SET image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/Bougainvillea%20glabra%20blossom%20-%20Thailand%202.jpg?width=1200', video_url='https://www.youtube.com/watch?v=t3ntjelO2wU' WHERE name='Balcony Flower Pack';
UPDATE plant_packages SET image_url='/images/categories/succulents.jpg', video_url='https://www.youtube.com/watch?v=VlDCoQomPCE' WHERE name='Mini Desk Succulent Pack';
UPDATE plant_packages SET image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/Snake%20plant.jpg?width=1200', video_url='https://www.youtube.com/watch?v=CFoV5-yCfi0' WHERE name='Air Purifier Office Pack';

UPDATE blog_posts SET image_url='/images/categories/indoor-plants.jpg' WHERE slug='best-indoor-plants-sri-lankan-homes';
UPDATE blog_posts SET image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/Bougainvillea%20glabra%20blossom%20-%20Thailand%202.jpg?width=1200' WHERE slug='how-to-start-balcony-garden';
UPDATE blog_posts SET image_url='https://commons.wikimedia.org/wiki/Special:Redirect/file/Snake%20plant.jpg?width=1200' WHERE slug='common-plant-care-mistakes';
UPDATE order_items oi JOIN plants p ON oi.item_type='plant' AND oi.item_id=p.id SET oi.image_url=p.image_url;

-- ============================================================
-- LATEST PLANT COLLECTION ADDITIONS
-- Red Rose + three additional real-photo plants
-- ============================================================
INSERT INTO plants (
  category_id, name, slug, scientific_name, price, discount_price, stock,
  image_url, video_url, description, care_summary, sunlight, watering,
  soil, humidity, difficulty
) VALUES
(2, 'Red Rose Plant', 'red-rose-plant', 'Rosa hybrid', 1950, 1690, 32,
 '/images/plants/red-rose.jpg', NULL,
 'A beautiful red rose plant in a nursery pot for balconies, entrances and sunny home gardens.',
 'Give morning sunlight, water when the upper soil starts to dry and remove faded flowers.',
 'Morning sun or 5-6 hours bright light', 'When the top soil begins to dry',
 'Rich well-draining rose potting mix', 'Medium', 'Easy'),

(1, 'Money Plant', 'money-plant', 'Epipremnum aureum', 1750, 1490, 38,
 '/images/plants/money-plant.jpg', NULL,
 'A trailing green indoor plant that looks attractive on shelves, desks and hanging pots.',
 'Keep in bright indirect light and water only after the upper soil becomes slightly dry.',
 'Bright indirect light', 'Once or twice per week',
 'Loose well-draining indoor potting mix', 'Medium', 'Very Easy'),

(2, 'Arabian Jasmine Plant', 'arabian-jasmine-plant', 'Jasminum sambac', 2100, 1850, 24,
 '/images/plants/jasmine-plant.jpg', NULL,
 'A fragrant white-flowering jasmine plant suitable for sunny balconies, verandas and home gardens.',
 'Provide morning sunlight, regular watering and light pruning after flowering.',
 'Morning sun to bright light', 'Three times per week',
 'Fertile well-draining garden soil', 'Medium to high', 'Easy'),

(2, 'Phalaenopsis Orchid', 'phalaenopsis-orchid', 'Phalaenopsis hybrid', 3900, 3490, 14,
 '/images/plants/phalaenopsis-orchid.jpg', NULL,
 'An elegant potted orchid with long-lasting flowers for living rooms, gifts and office reception areas.',
 'Keep in bright indirect light and water the bark mix only when it is nearly dry.',
 'Bright indirect light', 'About once per week',
 'Orchid bark mix with excellent drainage', 'Medium to high', 'Medium');

INSERT INTO plant_images (plant_id, image_url)
SELECT id, '/images/plants/red-rose.jpg' FROM plants WHERE slug = 'red-rose-plant';
INSERT INTO plant_images (plant_id, image_url)
SELECT id, '/images/plants/money-plant.jpg' FROM plants WHERE slug = 'money-plant';
INSERT INTO plant_images (plant_id, image_url)
SELECT id, '/images/plants/jasmine-plant.jpg' FROM plants WHERE slug = 'arabian-jasmine-plant';
INSERT INTO plant_images (plant_id, image_url)
SELECT id, '/images/plants/phalaenopsis-orchid.jpg' FROM plants WHERE slug = 'phalaenopsis-orchid';

INSERT INTO care_guides (
  plant_id, title, guide_text, watering, sunlight, fertilizer, pruning,
  common_problems, video_url
)
SELECT id, 'Red Rose Plant Care Guide',
 'Keep the rose in a sunny airy position, water deeply without soaking the roots and remove faded flowers to encourage new blooms.',
 'When the top soil begins to dry', 'Morning sun or 5-6 hours bright light',
 'Use rose fertilizer every three to four weeks during active growth.',
 'Remove faded flowers and weak or damaged stems with clean pruning shears.',
 'Poor flowering can result from low light. Yellow leaves can result from excess water or poor drainage.',
 NULL
FROM plants WHERE slug = 'red-rose-plant';

INSERT INTO care_guides (
  plant_id, title, guide_text, watering, sunlight, fertilizer, pruning,
  common_problems, video_url
)
SELECT id, 'Money Plant Care Guide',
 'Money plant grows well in bright filtered light. Trim long vines when needed and avoid leaving the pot in standing water.',
 'Once or twice per week', 'Bright indirect light',
 'Apply a mild balanced liquid fertilizer once a month.',
 'Trim long vines above a leaf node to encourage a fuller plant.',
 'Yellow leaves commonly indicate too much water. Pale growth can indicate insufficient light.',
 NULL
FROM plants WHERE slug = 'money-plant';

INSERT INTO care_guides (
  plant_id, title, guide_text, watering, sunlight, fertilizer, pruning,
  common_problems, video_url
)
SELECT id, 'Arabian Jasmine Care Guide',
 'Jasmine flowers best with good sunlight, consistent moisture and regular removal of weak or finished growth.',
 'Three times per week', 'Morning sun to bright light',
 'Use flowering-plant fertilizer every three to four weeks.',
 'Prune lightly after flowering and remove weak or crossing stems.',
 'Bud drop can result from irregular watering, low light or pest stress.',
 NULL
FROM plants WHERE slug = 'arabian-jasmine-plant';

INSERT INTO care_guides (
  plant_id, title, guide_text, watering, sunlight, fertilizer, pruning,
  common_problems, video_url
)
SELECT id, 'Phalaenopsis Orchid Care Guide',
 'Place the orchid in bright filtered light, let water drain completely and keep water away from the central crown.',
 'About once per week', 'Bright indirect light',
 'Use a diluted orchid fertilizer every two to four weeks.',
 'After flowering, trim a dry flower spike near the base using clean scissors.',
 'Root rot is caused by trapped water. Wrinkled leaves can indicate dehydration or damaged roots.',
 NULL
FROM plants WHERE slug = 'phalaenopsis-orchid';

UPDATE order_items oi
JOIN plants p ON oi.item_type = 'plant' AND oi.item_id = p.id
SET oi.image_url = p.image_url;

