export const photos: Record<string, { file: string; width: number; alt: string }> = {
  'hanoi-ninhbinh': {
    file: 'ninh-binh', width: 1376,
    alt: 'Thuyền nhỏ giữa những dãy núi đá vôi ở Ninh Bình',
  },
  'hoian-danang': {
    file: 'da-nang', width: 1440,
    alt: 'Bãi biển Mỹ Khê và hàng dừa ven biển Đà Nẵng nhìn từ trên cao',
  },
  'hcm-cantho': {
    file: 'can-tho', width: 1440,
    alt: 'Thuyền hàng trên chợ nổi Cái Răng ở Cần Thơ',
  },
};


// Match only known destinations. For a custom place, use the generic landscape.
export function destinationImage(place: string) {
  const name = place.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd');
  const match = Object.values(photos).find(photo => photo.file === name.replace(/\s+/g, '-'));
  return '/images/landing/' + (match ? match.file + '-720.webp' : 'sunrise-small.webp');
}
