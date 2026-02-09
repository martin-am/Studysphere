// src/floorSpotsData.js
export const floorSpots = [
    // Homer Babbidge Floor 1 (Building ID 1, Floor 1)
    {
        id: "hb_f1_north",
        floorId: "Floor_1", // Matching standard format if possible, or just used for filtering
        buildingId: 1,
        floorCode: "1",
        name: "North Reading Room",
        description: "A spacious area with large tables and plenty of natural light. Great for group work.",
        imageUrl: "https://lib.uconn.edu/wp-content/uploads/2018/01/HBL-North-Reading-Room.jpg",
        tags: ["Group Work", "Natural Light", "Large Tables"],
        amenities: ["outlets", "whiteboards", "wifi"],
        avgRating: 4.2,
        reviewCount: 45
    },
    {
        id: "hb_f1_cafe",
        floorId: "Floor_1",
        buildingId: 1,
        floorCode: "1",
        name: "Bookworm Cafe Area",
        description: "Casual seating near the cafe. Has some noise but good vibes and coffee nearby.",
        imageUrl: "https://dining.uconn.edu/wp-content/uploads/sites/49/2016/09/Bookworm-Cafe-1.jpg",
        tags: ["Social", "Coffee", "Casual"],
        amenities: ["food", "wifi", "social_atmosphere"],
        avgRating: 4.6,
        reviewCount: 89
    },
    {
        id: "hb_f1_tech",
        floorId: "Floor_1",
        buildingId: 1,
        floorCode: "1",
        name: "Tech Help Commons",
        description: "Near the ITS help desk. Computers available and tech support nearby.",
        imageUrl: "https://uconntoday.uconn.edu/wp-content/uploads/2019/09/IMG_8884.jpg",
        tags: ["Computers", "Support", "Busy"],
        amenities: ["computers", "help_desk", "printers"],
        avgRating: 3.8,
        reviewCount: 22
    },

    // Homer Babbidge Floor 3 (Building ID 1, Floor 3)
    {
        id: "hb_f3_silent",
        floorId: "Floor_3",
        buildingId: 1,
        floorCode: "3",
        name: "Silent Study Wing",
        description: "Strictly silent area with individual carrels. Perfect for deep focus.",
        imageUrl: "https://lib.uconn.edu/wp-content/uploads/2014/12/hbl-silent.jpg",
        tags: ["Silent", "Focus", "Carrels"],
        amenities: ["outlets", "wifi"],
        avgRating: 4.8,
        reviewCount: 112
    },
    {
        id: "hb_f3_stacks",
        floorId: "Floor_3",
        buildingId: 1,
        floorCode: "3",
        name: "Book Stacks Seating",
        description: "Hidden desks between the bookshelves. Very secluded.",
        imageUrl: "https://live.staticflickr.com/3719/10842277636_609da02967_b.jpg",
        tags: ["Secluded", "Hidden", "Quiet"],
        amenities: ["wifi", "archives"],
        avgRating: 4.1,
        reviewCount: 34
    }
];
