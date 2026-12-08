const goldDecksPost = 'https://www.instagram.com/p/DgU8pbUGB7Q/';
const redDecksPost = 'https://www.instagram.com/p/DgSJsTskWWO/';

export const clubLogo = '/brand/ddropp-instagram.jpg';
export const clubPhotoCredit = '@_melchy_p.h.y';

export type ClubPhoto = {
  src: string;
  alt: string;
  caption: string;
  post: string;
};

export const clubPhotos = {
  redDecks: {
    src: '/club/red-decks.webp',
    alt: 'A DJ raises a hand behind the decks, facing the D-DROPP crowd under red lights.',
    caption: 'Behind the decks',
    post: redDecksPost,
  },
  goldDecks: {
    src: '/club/gold-decks.webp',
    alt: 'A performer raises an arm in front of gold and green stage lights at D-DROPP.',
    caption: 'On stage',
    post: goldDecksPost,
  },
  danceFloor: {
    src: '/club/dance-floor.webp',
    alt: 'Guests dancing together on the D-DROPP dance floor.',
    caption: 'On the dance floor',
    post: goldDecksPost,
  },
  crowd: {
    src: '/club/crowd.webp',
    alt: 'A guest smiles and dances with the crowd at D-DROPP.',
    caption: 'In the crowd',
    post: redDecksPost,
  },
} satisfies Record<string, ClubPhoto>;
