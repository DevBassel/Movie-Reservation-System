import { RoleType } from '../../modules/auth/enums/roleType.enum';
import { OrderStatus } from '../../modules/order/enums/order-status.enum';

export const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';
export const DEMO_PASSWORD = 'Demo@12345';

export interface CategorySeed {
  name: string;
  slug: string;
}

export interface MovieSeed {
  title: string;
  slug: string;
  discription: string;
  categorySlug: string;
  posterPath: string;
  seats: number;
  price: number;
  showtimeDayOffset: number;
  showtimeHour: number;
  showtimeMinute: number;
}

export interface UserSeed {
  name: string;
  email: string;
  password: string;
  role: RoleType;
}

export interface OrderSeed {
  userEmail: string;
  movieSlug: string;
  status: OrderStatus;
  seats: number;
}

export interface SeedResult {
  categoriesCreated: number;
  categoriesUpdated: number;
  mediaCreated: number;
  moviesCreated: number;
  moviesSkipped: number;
  usersCreated: number;
  usersSkipped: number;
  ordersCreated: number;
  ordersSkipped: number;
  reservatsCreated: number;
}

export const CATEGORY_SEEDS: CategorySeed[] = [
  { name: 'Action', slug: 'action' },
  { name: 'Adventure', slug: 'adventure' },
  { name: 'Animation', slug: 'animation' },
  { name: 'Comedy', slug: 'comedy' },
  { name: 'Crime', slug: 'crime' },
  { name: 'Drama', slug: 'drama' },
  { name: 'Fantasy', slug: 'fantasy' },
  { name: 'Horror', slug: 'horror' },
  { name: 'Mystery', slug: 'mystery' },
  { name: 'Romance', slug: 'romance' },
  { name: 'Sci-Fi', slug: 'sci-fi' },
  { name: 'Thriller', slug: 'thriller' },
];

export const MOVIE_SEEDS: MovieSeed[] = [
  {
    title: 'The Shawshank Redemption',
    slug: 'the-shawshank-redemption',
    discription:
      'Wrongly convicted banker Andy Dufresne forms an unlikely friendship with a fellow inmate and quietly plans his escape from Shawshank State Penitentiary.',
    categorySlug: 'drama',
    posterPath: '/9cqNxx0GxF0bflZmeSMuL5tnGzr.jpg',
    seats: 80,
    price: 12,
    showtimeDayOffset: 1,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'The Godfather',
    slug: 'the-godfather',
    discription:
      'The aging patriarch of an organized crime dynasty transfers control of his empire to his reluctant youngest son, Michael Corleone.',
    categorySlug: 'crime',
    posterPath: '/3bhkrj58Vtu7enYsRolD1fZdja1.jpg',
    seats: 90,
    price: 14,
    showtimeDayOffset: 1,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'The Dark Knight',
    slug: 'the-dark-knight',
    discription:
      'Batman raises the stakes in his war on crime, but the Joker pushes Gotham City and its heroes to the edge of chaos.',
    categorySlug: 'action',
    posterPath: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
    seats: 100,
    price: 15,
    showtimeDayOffset: 2,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'Inception',
    slug: 'inception',
    discription:
      'A thief who steals corporate secrets through dream-sharing technology is given the inverse task of planting an idea in a target mind.',
    categorySlug: 'sci-fi',
    posterPath: '/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg',
    seats: 100,
    price: 15,
    showtimeDayOffset: 2,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'Interstellar',
    slug: 'interstellar',
    discription:
      'With Earth dying, a former NASA pilot leads a mission through a wormhole in search of a new home for humanity.',
    categorySlug: 'sci-fi',
    posterPath: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    seats: 100,
    price: 15,
    showtimeDayOffset: 3,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'Pulp Fiction',
    slug: 'pulp-fiction',
    discription:
      'The lives of two mob hitmen, a boxer, a gangster and his wife intertwine in four tales of violence and redemption.',
    categorySlug: 'crime',
    posterPath: '/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg',
    seats: 80,
    price: 13,
    showtimeDayOffset: 3,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'Fight Club',
    slug: 'fight-club',
    discription:
      'An insomniac office worker and a soap salesman form an underground fight club that spirals into something far more dangerous.',
    categorySlug: 'drama',
    posterPath: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg',
    seats: 80,
    price: 13,
    showtimeDayOffset: 4,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'Forrest Gump',
    slug: 'forrest-gump',
    discription:
      'A kind-hearted man from Alabama witnesses and influences several defining moments of twentieth-century American history.',
    categorySlug: 'drama',
    posterPath: '/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg',
    seats: 90,
    price: 12,
    showtimeDayOffset: 4,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'The Matrix',
    slug: 'the-matrix',
    discription:
      'A hacker discovers that reality is a simulation controlled by machines and joins a rebellion to free humanity.',
    categorySlug: 'sci-fi',
    posterPath: '/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg',
    seats: 100,
    price: 14,
    showtimeDayOffset: 5,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'Gladiator',
    slug: 'gladiator',
    discription:
      'A betrayed Roman general rises through the gladiatorial arena to seek revenge against the corrupt emperor who destroyed his family.',
    categorySlug: 'action',
    posterPath: '/ty8TGRuvJLPUmAR1H1nRIsgwvim.jpg',
    seats: 100,
    price: 14,
    showtimeDayOffset: 5,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'Parasite',
    slug: 'parasite',
    discription:
      'A struggling family schemes their way into the household of a wealthy Seoul family, with consequences that spiral out of control.',
    categorySlug: 'thriller',
    posterPath: '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
    seats: 80,
    price: 15,
    showtimeDayOffset: 6,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'Spirited Away',
    slug: 'spirited-away',
    discription:
      'A young girl wanders into a world of spirits and must work in a bathhouse to free her parents and find her way home.',
    categorySlug: 'animation',
    posterPath: '/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg',
    seats: 70,
    price: 12,
    showtimeDayOffset: 6,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'Your Name.',
    slug: 'your-name',
    discription:
      'Two teenagers who have never met begin swapping bodies and discover a connection that transcends time and distance.',
    categorySlug: 'animation',
    posterPath: '/q719jXXEzOoYaps6babgKnONONX.jpg',
    seats: 70,
    price: 12,
    showtimeDayOffset: 7,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'Oppenheimer',
    slug: 'oppenheimer',
    discription:
      'The story of J. Robert Oppenheimer, the physicist who led the Manhattan Project and helped create the first atomic bomb.',
    categorySlug: 'drama',
    posterPath: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    seats: 120,
    price: 18,
    showtimeDayOffset: 7,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'Dune: Part Two',
    slug: 'dune-part-two',
    discription:
      'Paul Atreides unites with the Fremen to seek revenge against those who destroyed his family while facing a choice between love and destiny.',
    categorySlug: 'sci-fi',
    posterPath: '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    seats: 120,
    price: 18,
    showtimeDayOffset: 8,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'Spider-Man: Across the Spider-Verse',
    slug: 'spider-man-across-the-spider-verse',
    discription:
      'Miles Morales is catapulted across the multiverse, where he clashes with a team of Spider-People over how to handle a new threat.',
    categorySlug: 'animation',
    posterPath: '/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
    seats: 110,
    price: 16,
    showtimeDayOffset: 8,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'The Batman',
    slug: 'the-batman',
    discription:
      'In his second year fighting crime, Batman follows a trail of cryptic clues left by a serial killer targeting Gotham City elites.',
    categorySlug: 'action',
    posterPath: '/74xTEgt7R36Fpooo50r9T25onhq.jpg',
    seats: 110,
    price: 16,
    showtimeDayOffset: 9,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'Top Gun: Maverick',
    slug: 'top-gun-maverick',
    discription:
      'After thirty years of service, Pete "Maverick" Mitchell trains a detachment of elite graduates for a nearly impossible mission.',
    categorySlug: 'action',
    posterPath: '/62HCnUTziyWcpDaBO2i1DX17ljH.jpg',
    seats: 110,
    price: 16,
    showtimeDayOffset: 9,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'Joker',
    slug: 'joker',
    discription:
      'A failed comedian in a decaying Gotham City is pushed toward a violent transformation into the criminal known as the Joker.',
    categorySlug: 'crime',
    posterPath: '/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg',
    seats: 90,
    price: 14,
    showtimeDayOffset: 10,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'Whiplash',
    slug: 'whiplash',
    discription:
      'A promising young drummer enrolls at a cutthroat music conservatory where an abusive instructor pushes him toward greatness.',
    categorySlug: 'drama',
    posterPath: '/7fn624j5lj3xTme2SgiLCeuedmO.jpg',
    seats: 70,
    price: 12,
    showtimeDayOffset: 10,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'The Grand Budapest Hotel',
    slug: 'the-grand-budapest-hotel',
    discription:
      'A legendary concierge and his lobby boy become embroiled in the theft of a priceless painting and a battle over an enormous family fortune.',
    categorySlug: 'comedy',
    posterPath: '/eWdyYQreja6JGCzqHWXpWHDrrPo.jpg',
    seats: 70,
    price: 12,
    showtimeDayOffset: 11,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'Mad Max: Fury Road',
    slug: 'mad-max-fury-road',
    discription:
      'In a post-apocalyptic wasteland, Max teams up with Furiosa to flee a tyrant and his army in a relentless road war.',
    categorySlug: 'action',
    posterPath: '/hA2ple9q4qnwxp3hKVNhroipsir.jpg',
    seats: 100,
    price: 15,
    showtimeDayOffset: 11,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'La La Land',
    slug: 'la-la-land',
    discription:
      'A jazz pianist and an aspiring actress fall in love in Los Angeles while pursuing their dreams and navigating ambition and compromise.',
    categorySlug: 'romance',
    posterPath: '/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg',
    seats: 80,
    price: 13,
    showtimeDayOffset: 12,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'The Lord of the Rings: The Fellowship of the Ring',
    slug: 'the-lord-of-the-rings-the-fellowship-of-the-ring',
    discription:
      'A young hobbit named Frodo inherits a powerful ring and sets out with a fellowship to destroy it before darkness consumes Middle-earth.',
    categorySlug: 'adventure',
    posterPath: '/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg',
    seats: 120,
    price: 16,
    showtimeDayOffset: 12,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'The Wolf of Wall Street',
    slug: 'the-wolf-of-wall-street',
    discription:
      'New York stockbroker Jordan Belfort builds a fraudulent empire through excess, corruption and reckless ambition.',
    categorySlug: 'comedy',
    posterPath: '/34m2tygAYBGqA9MXKhRDtzY88H.jpg',
    seats: 100,
    price: 15,
    showtimeDayOffset: 13,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'Shutter Island',
    slug: 'shutter-island',
    discription:
      'A U.S. Marshal investigates the disappearance of a patient at a remote psychiatric hospital and uncovers a disturbing conspiracy.',
    categorySlug: 'mystery',
    posterPath: '/kve20tXwUZpu4GUX8l6X7Z4jmL6.jpg',
    seats: 90,
    price: 14,
    showtimeDayOffset: 13,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'Harry Potter and the Sorcerer\u2019s Stone',
    slug: 'harry-potter-and-the-sorcerers-stone',
    discription:
      'An orphaned boy discovers on his eleventh birthday that he is a wizard and begins his first year at Hogwarts School of Witchcraft and Wizardry.',
    categorySlug: 'fantasy',
    posterPath: '/wuMc08IPKEatf9rnMNXvIDxqP4W.jpg',
    seats: 100,
    price: 14,
    showtimeDayOffset: 14,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
  {
    title: 'The Shining',
    slug: 'the-shining',
    discription:
      'A writer takes a winter caretaker job at an isolated mountain hotel, where supernatural forces drive him toward violence.',
    categorySlug: 'horror',
    posterPath: '/xazWoLealQwEgqZ89MLZklLZD3k.jpg',
    seats: 80,
    price: 13,
    showtimeDayOffset: 14,
    showtimeHour: 21,
    showtimeMinute: 0,
  },
  {
    title: 'Titanic',
    slug: 'titanic',
    discription:
      'A young aristocrat falls in love with a penniless artist aboard the ill-fated maiden voyage of the RMS Titanic.',
    categorySlug: 'romance',
    posterPath: '/9xjZS2rlVxm8SFx8kPC3aIGCOYQ.jpg',
    seats: 120,
    price: 14,
    showtimeDayOffset: 15,
    showtimeHour: 18,
    showtimeMinute: 0,
  },
];

export const USER_SEEDS: UserSeed[] = [
  {
    name: 'Omar Hassan',
    email: 'admin@example.com',
    password: DEMO_PASSWORD,
    role: RoleType.ADMIN,
  },
  {
    name: 'Ahmed Ali',
    email: 'ahmed.ali@example.com',
    password: DEMO_PASSWORD,
    role: RoleType.USER,
  },
  {
    name: 'Sara Mohamed',
    email: 'sara.mohamed@example.com',
    password: DEMO_PASSWORD,
    role: RoleType.USER,
  },
  {
    name: 'Mona Khaled',
    email: 'mona.khaled@example.com',
    password: DEMO_PASSWORD,
    role: RoleType.USER,
  },
  {
    name: 'Youssef Ibrahim',
    email: 'youssef.ibrahim@example.com',
    password: DEMO_PASSWORD,
    role: RoleType.USER,
  },
  {
    name: 'Layla Mahmoud',
    email: 'layla.mahmoud@example.com',
    password: DEMO_PASSWORD,
    role: RoleType.USER,
  },
  {
    name: 'Karim Mostafa',
    email: 'karim.mostafa@example.com',
    password: DEMO_PASSWORD,
    role: RoleType.USER,
  },
];

export const ORDER_SEEDS: OrderSeed[] = [
  // Successful orders with active reservations.
  {
    userEmail: 'ahmed.ali@example.com',
    movieSlug: 'the-shawshank-redemption',
    status: OrderStatus.SUCCESSED,
    seats: 2,
  },
  {
    userEmail: 'ahmed.ali@example.com',
    movieSlug: 'inception',
    status: OrderStatus.SUCCESSED,
    seats: 3,
  },
  {
    userEmail: 'sara.mohamed@example.com',
    movieSlug: 'the-dark-knight',
    status: OrderStatus.SUCCESSED,
    seats: 2,
  },
  {
    userEmail: 'sara.mohamed@example.com',
    movieSlug: 'parasite',
    status: OrderStatus.SUCCESSED,
    seats: 1,
  },
  {
    userEmail: 'mona.khaled@example.com',
    movieSlug: 'dune-part-two',
    status: OrderStatus.SUCCESSED,
    seats: 4,
  },
  {
    userEmail: 'mona.khaled@example.com',
    movieSlug: 'spirited-away',
    status: OrderStatus.SUCCESSED,
    seats: 2,
  },
  {
    userEmail: 'youssef.ibrahim@example.com',
    movieSlug: 'the-godfather',
    status: OrderStatus.SUCCESSED,
    seats: 2,
  },
  {
    userEmail: 'youssef.ibrahim@example.com',
    movieSlug: 'oppenheimer',
    status: OrderStatus.SUCCESSED,
    seats: 3,
  },
  {
    userEmail: 'layla.mahmoud@example.com',
    movieSlug: 'la-la-land',
    status: OrderStatus.SUCCESSED,
    seats: 2,
  },
  {
    userEmail: 'karim.mostafa@example.com',
    movieSlug: 'the-batman',
    status: OrderStatus.SUCCESSED,
    seats: 1,
  },
  // Pending orders waiting for payment.
  {
    userEmail: 'ahmed.ali@example.com',
    movieSlug: 'interstellar',
    status: OrderStatus.PENDING,
    seats: 2,
  },
  {
    userEmail: 'sara.mohamed@example.com',
    movieSlug: 'the-matrix',
    status: OrderStatus.PENDING,
    seats: 3,
  },
  {
    userEmail: 'mona.khaled@example.com',
    movieSlug: 'joker',
    status: OrderStatus.PENDING,
    seats: 2,
  },
  {
    userEmail: 'youssef.ibrahim@example.com',
    movieSlug: 'gladiator',
    status: OrderStatus.PENDING,
    seats: 2,
  },
  {
    userEmail: 'layla.mahmoud@example.com',
    movieSlug: 'titanic',
    status: OrderStatus.PENDING,
    seats: 4,
  },
  {
    userEmail: 'karim.mostafa@example.com',
    movieSlug: 'top-gun-maverick',
    status: OrderStatus.PENDING,
    seats: 2,
  },
  // Failed payment attempts.
  {
    userEmail: 'ahmed.ali@example.com',
    movieSlug: 'pulp-fiction',
    status: OrderStatus.FAILED,
    seats: 1,
  },
  {
    userEmail: 'sara.mohamed@example.com',
    movieSlug: 'fight-club',
    status: OrderStatus.FAILED,
    seats: 2,
  },
  {
    userEmail: 'layla.mahmoud@example.com',
    movieSlug: 'your-name',
    status: OrderStatus.FAILED,
    seats: 1,
  },
  {
    userEmail: 'karim.mostafa@example.com',
    movieSlug: 'whiplash',
    status: OrderStatus.FAILED,
    seats: 2,
  },
  // Canceled orders.
  {
    userEmail: 'mona.khaled@example.com',
    movieSlug: 'forrest-gump',
    status: OrderStatus.CANCELED,
    seats: 2,
  },
  {
    userEmail: 'youssef.ibrahim@example.com',
    movieSlug: 'the-shining',
    status: OrderStatus.CANCELED,
    seats: 1,
  },
  {
    userEmail: 'layla.mahmoud@example.com',
    movieSlug: 'the-grand-budapest-hotel',
    status: OrderStatus.CANCELED,
    seats: 2,
  },
  {
    userEmail: 'karim.mostafa@example.com',
    movieSlug: 'mad-max-fury-road',
    status: OrderStatus.CANCELED,
    seats: 2,
  },
  {
    userEmail: 'sara.mohamed@example.com',
    movieSlug: 'harry-potter-and-the-sorcerers-stone',
    status: OrderStatus.CANCELED,
    seats: 2,
  },
];
