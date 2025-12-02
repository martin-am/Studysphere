// src/detailedSpotsData.js

// Detailed data for individual study spots within each building
export const buildingDetails = {
  1: { // Homer Babbidge Library
    id: 1,
    name: "Homer Babbidge Library",
    floors: [
      {
        floorNumber: 1,
        floorName: "Ground Floor",
        spots: [
          {
            id: "hbl-1-1",
            name: "Main Reading Room",
            images: [
              "https://lib.uconn.edu/wp-content/uploads/2014/12/hbl-reading-room.jpg",
              "https://lib.uconn.edu/wp-content/uploads/2014/12/hbl-interior.jpg"
            ],
            description: "Large, open reading area with natural lighting and comfortable seating.",
            capacity: 120,
            currentOccupancy: 85,
            outlets: 95, // percentage of seats with outlets
            noiseLevel: 2, // 1-5 scale (1=silent, 5=loud)
            lighting: 4.5, // 1-5 scale
            wifiSpeed: 4.2, // 1-5 scale
            amenities: ["Power Outlets", "Natural Light", "Comfortable Seating", "Printing Nearby"],
            reviews: [
              {
                id: 1,
                author: "Sarah J.",
                rating: 5,
                date: "2025-11-10",
                comment: "Perfect for long study sessions. Lots of natural light and plenty of outlets. Can get busy during finals week."
              },
              {
                id: 2,
                author: "Mike T.",
                rating: 4,
                date: "2025-11-08",
                comment: "Great atmosphere but can be hard to find a seat during peak hours. WiFi is excellent."
              }
            ]
          },
          {
            id: "hbl-1-2",
            name: "Collaboration Commons",
            images: [
              "https://lib.uconn.edu/wp-content/uploads/2015/03/collaboration-space.jpg"
            ],
            description: "Group study area with whiteboards and movable furniture.",
            capacity: 40,
            currentOccupancy: 28,
            outlets: 80,
            noiseLevel: 4,
            lighting: 4,
            wifiSpeed: 4.5,
            amenities: ["Whiteboards", "Group Tables", "Power Outlets", "Flexible Seating"],
            reviews: [
              {
                id: 3,
                author: "Emily R.",
                rating: 5,
                date: "2025-11-12",
                comment: "Best spot for group projects! Whiteboards are super helpful and the space is designed well."
              }
            ]
          }
        ]
      },
      {
        floorNumber: 2,
        floorName: "Second Floor",
        spots: [
          {
            id: "hbl-2-1",
            name: "Quiet Study Zone",
            images: [
              "https://lib.uconn.edu/wp-content/uploads/2016/01/quiet-study.jpg"
            ],
            description: "Silent study area with individual carrels and desk lamps.",
            capacity: 60,
            currentOccupancy: 42,
            outlets: 100,
            noiseLevel: 1,
            lighting: 5,
            wifiSpeed: 4.3,
            amenities: ["Individual Carrels", "Desk Lamps", "Power Outlets", "Silent Zone"],
            reviews: [
              {
                id: 4,
                author: "David L.",
                rating: 5,
                date: "2025-11-11",
                comment: "Absolutely silent. Perfect for concentration. Every seat has an outlet and desk lamp."
              }
            ]
          }
        ]
      }
    ]
  },
  2: { // Wilbur Cross Building
    id: 2,
    name: "Wilbur Cross Building",
    floors: [
      {
        floorNumber: 1,
        floorName: "First Floor",
        spots: [
          {
            id: "wcb-1-1",
            name: "Lobby Study Area",
            images: [
              "https://today.uconn.edu/wp-content/uploads/2015/09/wilbur-cross-lobby.jpg"
            ],
            description: "Open lobby area with casual seating and natural light.",
            capacity: 30,
            currentOccupancy: 18,
            outlets: 60,
            noiseLevel: 3,
            lighting: 4,
            wifiSpeed: 4.0,
            amenities: ["Natural Light", "Casual Seating", "Coffee Shop Nearby"],
            reviews: [
              {
                id: 5,
                author: "Jessica M.",
                rating: 4,
                date: "2025-11-09",
                comment: "Good for casual studying. A bit noisy but the atmosphere is nice."
              }
            ]
          }
        ]
      }
    ]
  },
  3: { // Henry Ruthven Monteith Building
    id: 3,
    name: "Henry Ruthven Monteith Building",
    floors: [
      {
        floorNumber: 1,
        floorName: "First Floor",
        spots: [
          {
            id: "hrm-1-1",
            name: "Common Area",
            images: [
              "https://today.uconn.edu/wp-content/uploads/2014/03/monteith-study.jpg"
            ],
            description: "Multi-purpose study space with flexible seating.",
            capacity: 50,
            currentOccupancy: 22,
            outlets: 70,
            noiseLevel: 3,
            lighting: 3.5,
            wifiSpeed: 3.8,
            amenities: ["Flexible Seating", "Vending Machines", "Power Outlets"],
            reviews: [
              {
                id: 6,
                author: "Tom W.",
                rating: 3.5,
                date: "2025-11-07",
                comment: "Decent spot. Not too crowded but lighting could be better."
              }
            ]
          }
        ]
      }
    ]
  },
  4: { // Edward V. Gant Science Complex
    id: 4,
    name: "Edward V. Gant Science Complex",
    floors: [
      {
        floorNumber: 2,
        floorName: "Second Floor",
        spots: [
          {
            id: "gsc-2-1",
            name: "Science Study Lounge",
            images: [
              "https://campuspress.yale.edu/gant/files/2019/03/study-lounge.jpg"
            ],
            description: "Modern study lounge with collaborative and individual spaces.",
            capacity: 80,
            currentOccupancy: 65,
            outlets: 90,
            noiseLevel: 2,
            lighting: 4.8,
            wifiSpeed: 4.7,
            amenities: ["Modern Furniture", "Power Outlets", "Whiteboards", "Printer Access"],
            reviews: [
              {
                id: 7,
                author: "Rachel K.",
                rating: 5,
                date: "2025-11-13",
                comment: "Amazing space! Great for STEM students. Tons of outlets and the WiFi is super fast."
              },
              {
                id: 8,
                author: "Alex P.",
                rating: 4.5,
                date: "2025-11-12",
                comment: "Love the modern design. Perfect for group work or solo studying."
              }
            ]
          }
        ]
      }
    ]
  },
  5: { // Science 1 Research Center
    id: 5,
    name: "Science 1 Research Center",
    floors: [
      {
        floorNumber: 1,
        floorName: "First Floor",
        spots: [
          {
            id: "s1-1-1",
            name: "Research Commons",
            images: [
              "https://uconn.edu/content/uploads/2018/11/science-commons.jpg"
            ],
            description: "Quiet research area designed for graduate students and researchers.",
            capacity: 35,
            currentOccupancy: 15,
            outlets: 100,
            noiseLevel: 1,
            lighting: 4.5,
            wifiSpeed: 4.8,
            amenities: ["Individual Workstations", "Power Outlets", "Research Resources", "Silent Zone"],
            reviews: [
              {
                id: 9,
                author: "Dr. Chen",
                rating: 5,
                date: "2025-11-10",
                comment: "Excellent facility for focused research work. Very quiet and well-equipped."
              }
            ]
          }
        ]
      }
    ]
  },
  6: { // ITEB
    id: 6,
    name: "Info. Tech. Engineering Building (ITEB)",
    floors: [
      {
        floorNumber: 1,
        floorName: "Ground Floor",
        spots: [
          {
            id: "iteb-1-1",
            name: "Engineering Study Hub",
            images: [
              "https://engineering.uconn.edu/wp-content/uploads/sites/2259/2015/11/iteb-study.jpg"
            ],
            description: "Tech-focused study area with computer stations and collaboration spaces.",
            capacity: 70,
            currentOccupancy: 48,
            outlets: 100,
            noiseLevel: 3,
            lighting: 4.2,
            wifiSpeed: 5.0,
            amenities: ["Computer Stations", "Power Outlets Everywhere", "3D Printers", "Tech Support"],
            reviews: [
              {
                id: 10,
                author: "Priya S.",
                rating: 5,
                date: "2025-11-13",
                comment: "Best WiFi on campus! Perfect for engineering students. Outlets at every seat."
              },
              {
                id: 11,
                author: "James B.",
                rating: 4.5,
                date: "2025-11-11",
                comment: "Great tech resources. Can get a bit noisy with group projects but overall fantastic."
              }
            ]
          }
        ]
      },
      {
        floorNumber: 2,
        floorName: "Second Floor",
        spots: [
          {
            id: "iteb-2-1",
            name: "Collaboration Lab",
            images: [
              "https://engineering.uconn.edu/wp-content/uploads/sites/2259/2016/03/collab-lab.jpg"
            ],
            description: "Open lab space for team projects with presentation screens.",
            capacity: 45,
            currentOccupancy: 30,
            outlets: 95,
            noiseLevel: 4,
            lighting: 4,
            wifiSpeed: 4.9,
            amenities: ["Presentation Screens", "Whiteboards", "Power Outlets", "Project Tables"],
            reviews: [
              {
                id: 12,
                author: "Kevin L.",
                rating: 4,
                date: "2025-11-09",
                comment: "Perfect for team projects. Presentation screens are super helpful for practicing."
              }
            ]
          }
        ]
      }
    ]
  }
};
