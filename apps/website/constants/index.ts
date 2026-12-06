interface LinksType {
  id: number;
  /** Translation key under `links.*`; `title` is the English fallback. */
  key: string;
  title: string;
  url: string;
}
export const links: LinksType[] = [
  { id: 1, key: 'home', title: 'Home', url: '/' },
  { id: 2, key: 'about', title: 'About', url: '/about' },
  { id: 3, key: 'event', title: 'Event', url: '/events' },
  { id: 4, key: 'categories', title: 'Categories', url: '/categories' },
  { id: 5, key: 'halls', title: 'Halls', url: '/halls' },
  { id: 6, key: 'contact', title: 'Contact', url: '/contact' },
];
