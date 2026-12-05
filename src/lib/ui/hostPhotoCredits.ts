// The seeded host photos (public/hosts) are CC-licensed: the licence asks us to name the author and link the source.
// Keep in step with public/hosts/CREDITS.md; prisma/seed.test.ts checks both.
export type HostPhotoCredit = {
  host: string;
  subject: string;
  /** Served path, as stored in HostPhoto.url. */
  file: string;
  title: string;
  author: string;
  licence: string;
  url: string;
};

export const HOST_PHOTO_CREDITS: HostPhotoCredit[] = [
  { host: "Mila Kovačević", subject: "Sarma in a clay pot", file: "/hosts/mila-kovacevic/1.jpg", title: "Serbian Sarma.jpg", author: "Goran Andjelic", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Serbian_Sarma.jpg" },
  { host: "Mila Kovačević", subject: "Market stall at the Futog market", file: "/hosts/mila-kovacevic/2.jpg", title: "Futoška pijaca NS 08.jpg", author: "Adjusn", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Futo%C5%A1ka_pijaca_NS_08.jpg" },
  { host: "Mila Kovačević", subject: "Zmaj Jovina Street, Old Town", file: "/hosts/mila-kovacevic/3.jpg", title: "Wiki.Vojvodina II Zmaj Jovina Street 159.jpg", author: "Ванилица", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Wiki.Vojvodina_II_Zmaj_Jovina_Street_159.jpg" },
  { host: "Stevan Radić", subject: "Vineyards above Sremski Karlovci", file: "/hosts/stevan-radic/1.jpg", title: "RS-NS-SK-Karlóca028.JPG", author: "Szeder László", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:RS-NS-SK-Karl%C3%B3ca028.JPG" },
  { host: "Stevan Radić", subject: "Wine cellar in Sremski Karlovci", file: "/hosts/stevan-radic/2.jpg", title: "Podrum vinarije Bajilo Sremski Karlovci.jpg", author: "MarinaSimic", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Podrum_vinarije_Bajilo_Sremski_Karlovci.jpg" },
  { host: "Stevan Radić", subject: "A bottle of bermet", file: "/hosts/stevan-radic/3.jpg", title: "Vino Bermet.jpg", author: "Mar.S0711", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Vino_Bermet.jpg" },
  { host: "Nikola Varga", subject: "Petrovaradin clock tower", file: "/hosts/nikola-varga/1.jpg", title: "Clock tower at Petrovaradin Fortress 2.jpg", author: "Miluša Snidová", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Clock_tower_at_Petrovaradin_Fortress_2.jpg" },
  { host: "Nikola Varga", subject: "Gate of Petrovaradin Fortress", file: "/hosts/nikola-varga/2.jpg", title: "Gornja i donja Petrovaradinska tvrđava sa podgrađem - Petrovaradin Fortress 06.jpg", author: "BojanPavlukovic", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Gornja_i_donja_Petrovaradinska_tvr%C4%91ava_sa_podgra%C4%91em_-_Petrovaradin_Fortress_06.jpg" },
  { host: "Nikola Varga", subject: "Tunnel of Petrovaradin Fortress", file: "/hosts/nikola-varga/3.jpg", title: "Serbia-0333 - Tunnel to the Petrovaradin Fortress (7170042269).jpg", author: "Dennis G. Jarvis", licence: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Serbia-0333_-_Tunnel_to_the_Petrovaradin_Fortress_(7170042269).jpg" },
  { host: "Ana Lukić", subject: "Running path on the Danube quay", file: "/hosts/ana-lukic/1.jpg", title: "Sunčani kej, Novi Sad (1).JPG", author: "Micki", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Sun%C4%8Dani_kej,_Novi_Sad_(1).JPG" },
  { host: "Ana Lukić", subject: "Street art in Novi Sad", file: "/hosts/ana-lukic/2.jpg", title: "Grafit Tolerancija u Novom Sadu.jpg", author: "Miluša Snidová", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Grafit_Tolerancija_u_Novom_Sadu.jpg" },
  { host: "Ana Lukić", subject: "Bean stew lunch", file: "/hosts/ana-lukic/3.jpg", title: "Šareni pasulj obrok (pinto beans).jpg", author: "Petar Milošević", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:%C5%A0areni_pasulj_obrok_(pinto_beans).jpg" },
  { host: "Milan Popović", subject: "Krušedol Monastery", file: "/hosts/milan-popovic/1.jpg", title: "Krušedol monastery 34.jpg", author: "Djordje Stakić", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Kru%C5%A1edol_monastery_34.jpg" },
  { host: "Milan Popović", subject: "Novo Hopovo Monastery", file: "/hosts/milan-popovic/2.jpg", title: "Manastir Novo Hopovo 092.jpg", author: "Ванилица", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Manastir_Novo_Hopovo_092.jpg" },
  { host: "Milan Popović", subject: "Back road through Fruška Gora", file: "/hosts/milan-popovic/3.jpg", title: "2026-06-13 Fruška Gora National Park 8.jpg", author: "Alexkom000", licence: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:2026-06-13_Fru%C5%A1ka_Gora_National_Park_8.jpg" },
  { host: "Ivana Šarić", subject: "Forest path on Fruška Gora", file: "/hosts/ivana-saric/1.jpg", title: "Fruška gora - šumska staza u proleće.jpg", author: "Goonie Bagheera", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Fru%C5%A1ka_gora_-_%C5%A1umska_staza_u_prole%C4%87e.jpg" },
  { host: "Ivana Šarić", subject: "Mountain-bike trail", file: "/hosts/ivana-saric/2.jpg", title: "Twrch mountain bike trail, Cwmcarn Forest - geograph.org.uk - 5331953.jpg", author: "M J Roscoe", licence: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Twrch_mountain_bike_trail,_Cwmcarn_Forest_-_geograph.org.uk_-_5331953.jpg" },
  { host: "Ivana Šarić", subject: "Trail marking on Fruška Gora", file: "/hosts/ivana-saric/3.jpg", title: "2026-06-13 Fruška Gora National Park 11.jpg", author: "Alexkom000", licence: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:2026-06-13_Fru%C5%A1ka_Gora_National_Park_11.jpg" },
  { host: "Luka Đorđević", subject: "Pljeskavica with fries", file: "/hosts/luka-djordjevic/1.jpg", title: "Pleskavitsa.JPG", author: "Biso", licence: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:Pleskavitsa.JPG" },
  { host: "Luka Đorđević", subject: "Café terrace on Laze Telečkog", file: "/hosts/luka-djordjevic/2.jpg", title: "Башта сљезове боје - panoramio.jpg", author: "Саша Шљукић", licence: "CC BY 3.0", url: "https://commons.wikimedia.org/wiki/File:%D0%91%D0%B0%D1%88%D1%82%D0%B0_%D1%81%D1%99%D0%B5%D0%B7%D0%BE%D0%B2%D0%B5_%D0%B1%D0%BE%D1%98%D0%B5_-_panoramio.jpg" },
  { host: "Luka Đorđević", subject: "Vinyl records", file: "/hosts/luka-djordjevic/3.jpg", title: "Vinyl collection at a record store (Unsplash).jpg", author: "Mr Cup / Fabien Barral iammrcup", licence: "CC0", url: "https://commons.wikimedia.org/wiki/File:Vinyl_collection_at_a_record_store_(Unsplash).jpg" },
  { host: "Zoran Horvat", subject: "Fishing boat on the Danube", file: "/hosts/zoran-horvat/1.jpg", title: "Fishing boat on Danube river - Serbia.JPG", author: "Petar Milošević", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Fishing_boat_on_Danube_river_-_Serbia.JPG" },
  { host: "Zoran Horvat", subject: "Fish paprikash in a kettle", file: "/hosts/zoran-horvat/2.jpg", title: "A specialty of Baranja, Croatia cuisine, fish paprikash.jpg", author: "KajoC", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:A_specialty_of_Baranja,_Croatia_cuisine,_fish_paprikash.jpg" },
  { host: "Zoran Horvat", subject: "Boats at Fisherman's Island", file: "/hosts/zoran-horvat/3.jpg", title: "Čamci kod Ribarskog ostrva.JPG", author: "Micki", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:%C4%8Camci_kod_Ribarskog_ostrva.JPG" },
  { host: "Eva Molnár", subject: "Kuglof cake", file: "/hosts/eva-molnar/1.jpg", title: "Gugelhupf cake with Chestnuts.jpg", author: "Roozitaa", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Gugelhupf_cake_with_Chestnuts.jpg" },
  { host: "Eva Molnár", subject: "Hands kneading dough", file: "/hosts/eva-molnar/2.jpg", title: "Baker woman's hands kneading bread dough.jpg", author: "Shixart1985", licence: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Baker_woman%27s_hands_kneading_bread_dough.jpg" },
  { host: "Eva Molnár", subject: "Village street in Sremski Karlovci", file: "/hosts/eva-molnar/3.jpg", title: "Sremski Karlovci - Houses in the Street of Metropolitan Stratimirović.JPG", author: "Patrik Kunec", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Sremski_Karlovci_-_Houses_in_the_Street_of_Metropolitan_Stratimirovi%C4%87.JPG" },
];
