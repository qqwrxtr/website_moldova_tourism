// The 24 destinations. Every fact here comes from design/site/research.md.
// km: road distance from the Triumphal Arch in Chișinău, rounded to 5.
// tile: the aerial tile painted for the place; model: the 3D survey model, if any.

export const THEMES = { vin: 'Vin', manastiri: 'Mănăstiri', cetati: 'Cetăți și monumente', natura: 'Natură', sate: 'Sate și cultură', oras: 'Oraș' };
export const THEME_TAG = { vin: 'tag-vine', manastiri: 'tag-wheat', cetati: 'tag-forest', natura: 'tag-sprout', sate: 'tag-stubble', oras: 'tag-sun' };

export const DESTINATIONS = [
  // ── Vin ──
  {
    id: 'cricova', name: 'Cricova', theme: 'vin', km: 15, lat: 47.1485, lon: 28.8604, tile: 'cricova', seed: 12, model: 'cricova',
    line: 'Un oraș sub pământ: peste 120 km de galerii, cu străzi numite după vinuri.',
    facts: ['Crama a fost întemeiată în 1952, în galeriile unei foste cariere de calcar.', 'Peste 120 km de galerii, până la 80 m adâncime.', 'Străzile se numesc „Cabernet”, „Fetească”, „Aligote”, „Sauvignon”.', 'Colecția națională de vinuri, începută în 1954: circa 1,3 milioane de sticle.'],
    season: 'Tot anul; septembrie și octombrie pentru atmosfera de cules.',
    story: 'În 1952, vinificatorii Petru Ungureanu și Nicolae Sobolev au propus să păstreze vinul în tunelurile rămase după scoaterea pietrei. Din piatra de aici s-au ridicat multe case din Cricova, Chișinău și Bălți. A fost prima companie din Moldova care a făcut spumant prin fermentare în sticlă, după metoda tradițională.',
  },
  {
    id: 'milestii-mici', name: 'Mileștii Mici', theme: 'vin', km: 15, lat: 46.9209, lon: 28.8206, tile: 'cricova', seed: 22, model: null,
    line: 'Cea mai mare colecție de vinuri din lume, în Cartea Recordurilor din 2005.',
    facts: ['Calcarul s-a scos de aici din 1886; vinul se păstrează în galerii din 1969.', 'Peste 200 km de galerii, dintre care circa 55 km pentru vin, la 40–80 m adâncime.', 'Colecția de Aur: circa 1,5 milioane de sticle, recunoscută de Guinness World Records în 2005.', 'Sub pământ sunt 12–14 °C tot anul.'],
    season: 'Tot anul.',
    story: 'Sticlele stau culcate în nișe de câte 150 până la 1.500 de sticle. Cel mai vechi vin din colecție este din 1973. În anii ’90, în galerii a fost instalată chiar și o mică stație seismică.',
  },
  {
    id: 'purcari', name: 'Château Purcari', theme: 'vin', km: 115, lat: 46.5295, lon: 29.8719, tile: 'vines', seed: 44, model: null,
    line: 'Prima podgorie specializată din Basarabia, înființată în 1827.',
    facts: ['În 1827, un decret al țarului Nicolae I a înființat la Purcari prima podgorie specializată din Basarabia.', 'În 1878, „Negru de Purcari” a luat medalia de aur la Expoziția Universală de la Paris.', 'Se află în regiunea cu indicație geografică „Ștefan Vodă”.'],
    season: 'Mai–octombrie; culesul în septembrie și octombrie.',
    story: 'Crama își leagă locul de anul 1560, când domnitorul Alexandru Lăpușneanu a dăruit pământurile Purcarilor Mănăstirii Căpriana. Botanistul elvețian Louis-Vincent Tardent scria despre aceste locuri: „Dacă vrei să vezi raiul pe pământ, nu vei găsi un loc mai bun.”',
  },
  {
    id: 'castel-mimi', name: 'Castel Mimi', theme: 'vin', km: 50, lat: 46.8921, lon: 29.2918, tile: 'castle', seed: 73, model: 'mimi',
    line: 'Castelul din viile de la Bulboaca, început de Constantin Mimi în 1893.',
    facts: ['Constantin Mimi a început castelul pe moșia sa de la Bulboaca în 1893.', 'Vinurile lui au luat o medalie de argint la expoziția de la Torino din 1911.', 'Familia Trofim l-a restaurat din 2011; castelul s-a redeschis în 2016.'],
    season: 'Aprilie–octombrie pentru curte și terase; cramele, tot anul.',
    story: 'Mimi a studiat soiurile de viță doi ani la școala de agricultură de la Montpellier. Restaurarea a început când o reparație a fațadei a scos la iveală, sub straturi de tencuială, desenul original al castelului.',
  },
  {
    id: 'chateau-vartely', name: 'Château Vartely', theme: 'vin', km: 50, lat: 47.3803, lon: 28.8343, tile: 'vines', seed: 51, model: null,
    line: 'Cramă la marginea Orheiului, cu struguri din regiunile Codru și Valul lui Traian.',
    facts: ['Marca a fost lansată în 2004, iar complexul turistic s-a deschis în 2008.', 'Strugurii vin din podgoriile proprii din regiunile „Codru” și „Valul lui Traian”.', 'Turul cu degustare durează 2 ore.'],
    season: 'Tot anul; mai–octombrie pentru terasă.',
    story: 'Crama spune că numele vine dintr-o lectură maghiară a Orheiului, „vár + hely”, adică „locul cetății”. La marginea orașului are vile pentru până la 40 de oaspeți.',
  },
  {
    id: 'asconi', name: 'Asconi', theme: 'vin', km: 30, lat: 46.8394, lon: 29.0277, tile: 'village', seed: 66, model: null,
    line: 'Cramă de familie la Puhoi, cu căsuțe acoperite cu stuf.',
    facts: ['Cramă de familie, întemeiată în 1994.', 'În zece ani a plantat peste 500 ha de vie lângă satul Geamăna.', 'Din 2019 are o pensiune de 12 căsuțe cu acoperiș de stuf.'],
    season: 'Tot anul; vara pentru grădină și căsuțe.',
    story: 'Restaurantul familiei a refăcut rețete păstrate în familiile proprietarilor, „ca la bunica”. Acoperișurile de stuf sunt făcute de mână, iar vinurile roșii se învechesc în stejar american, maghiar și francez.',
  },
  // ── Mănăstiri ──
  {
    id: 'capriana', name: 'Mănăstirea Căpriana', theme: 'manastiri', km: 35, lat: 47.1164, lon: 28.5105, tile: 'church', seed: 61, model: 'capriana',
    line: 'Una dintre cele mai vechi mănăstiri ale Moldovei, atestată la 1429, în inima Codrilor.',
    facts: ['Atestată documentar în 1429, într-un hrisov al lui Alexandru cel Bun.', 'Biserica de piatră „Adormirea Maicii Domnului”, refăcută de Petru Rareș în 1542–1545, este cea mai veche biserică păstrată din Republica Moldova.', 'Închisă în 1962, redeschisă în 1989.'],
    season: 'Aprilie–octombrie, în pădurile Codrilor.',
    story: 'Hrisovul din 1429 o numește „mănăstirea de la Vâșnovăț, unde este egumen Chiprian”. Aici este înmormântat mitropolitul Gavriil Bănulescu-Bodoni. Căpriana a avut odinioară cea mai mare bibliotecă mănăstirească din Basarabia.',
  },
  {
    id: 'curchi', name: 'Mănăstirea Curchi', theme: 'manastiri', km: 60, lat: 47.3338, lon: 28.6531, tile: 'church', seed: 64, model: null,
    line: 'Mănăstirea refăcută din ruine cu bani strânși din toată țara.',
    facts: ['Întemeiată în 1773, când Iordache Curchi s-a călugărit și a pus bazele unui schit.', 'Prima biserică de piatră a fost sfințită la 21 septembrie 1810.', 'Între 1961 și 2002, clădirile au fost ocupate de un spital.'],
    season: 'Mai–octombrie.',
    story: 'După patru decenii de spital, călugării s-au întors și au refăcut complexul cu bani strânși de la donatori din toată țara, după un teleton din 2006 numit „Din ruine spre înălțare”.',
  },
  {
    id: 'hancu', name: 'Mănăstirea Hâncu', theme: 'manastiri', km: 60, lat: 47.0783, lon: 28.3219, tile: 'church', seed: 68, model: null,
    line: 'Mănăstire de maici în pădurea de lângă satul Bursuc, întemeiată de boierul Mihalcea Hâncu.',
    facts: ['Întemeiată de boierul Mihalcea Hâncu în 1678 (unele surse dau 1677).', 'A început ca schit de maici, cu hramul Sfintei Parascheva.', 'Redeschisă ca mănăstire de maici la 14 septembrie 1990.'],
    season: 'Mai–octombrie.',
    story: 'Tradiția spune că boierul a ridicat-o pentru fiica sa, care s-a călugărit sub numele Parascheva și a fost prima stareță. Pustiită de năvălirile tătare în secolul al XVIII-lea, a fost refăcută în 1772.',
  },
  {
    id: 'saharna', name: 'Mănăstirea Saharna', theme: 'manastiri', km: 100, lat: 47.6949, lon: 28.9651, tile: 'gorge', seed: 29, model: null,
    line: 'Mănăstire într-un defileu, cu un pârâu care cade în trepte spre Nistru.',
    facts: ['Mănăstirea „Sfânta Treime” a fost întemeiată în 1776 de schimonahul Vartolomeu Ciungu.', 'Lângă ea se află o mănăstire mai veche, săpată în stâncă, „Bunavestire”.', 'Închisă în 1964, redeschisă la 19 aprilie 1991.'],
    season: 'Aprilie–octombrie; primăvara pentru pârâu și cascadele lui.',
    story: 'Legenda spune că, după 40 de zile de post, Vartolomeu a văzut-o pe Maica Domnului înconjurată de foc ceresc pe stânca Grimidon. Urma lăsată în piatră se păstrează într-o capelă mică, sus pe stâncă.',
  },
  {
    id: 'tipova', name: 'Mănăstirea rupestră Țipova', theme: 'manastiri', km: 95, lat: 47.6018, lon: 28.9897, tile: 'river', seed: 33, model: null,
    line: 'Biserici și chilii săpate în stânca de deasupra Nistrului.',
    facts: ['E săpată într-o stâncă aflată la circa 90 m deasupra Nistrului.', 'Are trei complexe rupestre, cel mai vechi din secolele XI–XII.', 'Închisă în 1949, redeschisă în 1994.'],
    season: 'Mai–octombrie; iarna treptele din stâncă sunt alunecoase.',
    story: 'Tradiția orală spune că Ștefan cel Mare s-a cununat aici, în biserica Sfântul Nicolae, cu Maria Voichița. O altă legendă pune mormântul lui Orfeu la poalele cascadei de pe pârâul Țipova.',
  },
  {
    id: 'rudi', name: 'Rudi și Arcul Geodezic Struve', theme: 'manastiri', km: 195, lat: 48.3460, lon: 27.8917, tile: 'forest', seed: 41, model: null,
    line: 'O mănăstire în pădure și singurul loc din Moldova aflat în Patrimoniul Mondial UNESCO.',
    facts: ['Biserica de piatră „Sfânta Treime” poartă o inscripție din 1 iunie 1777.', 'Punctul „Rudi” al Arcului Geodezic Struve a fost măsurat în 1847.', 'Arcul Struve, 34 de puncte în 10 țări, este în Patrimoniul Mondial din 2005.'],
    season: 'Mai–octombrie, în pădurile de la Rudi și Arionești.',
    story: 'În anii 1840, topografii astronomului Friedrich Georg Wilhelm Struve au măsurat un arc de meridian de la Hammerfest, în Norvegia, până la Marea Neagră, ca să afle mărimea și forma Pământului. Una dintre stațiile lor a fost aici, la Rudi.',
  },
  // ── Cetăți și monumente ──
  {
    id: 'orheiul-vechi', name: 'Orheiul Vechi', theme: 'cetati', km: 55, lat: 47.3029, lon: 28.9679, tile: 'orhei', seed: 31, model: 'orhei',
    line: 'Mănăstire săpată în stâncă, deasupra Răutului, și satul Butuceni la poale.',
    facts: ['Un peisaj arheologic în defileul Răutului, ale cărui meandre se întind pe 7 km.', 'Hoarda de Aur a întemeiat aici orașul Șehr al-Cedid în jurul anului 1330.', 'În calcar sunt săpate circa 200 de peșteri.', 'Rezervație protejată prin lege din 2008, pe Lista indicativă UNESCO din 2017.'],
    season: 'Aprilie–octombrie, pentru apusurile de deasupra Răutului.',
    story: 'Pe promontoriul Butuceni, geții au ridicat una dintre cele mai mari așezări fortificate ale lumii lor. Mai târziu, călugării au săpat în stâncă mănăstirea „Peștera”, închisă în 1946 și readusă la viață de o nouă obște în 1996.',
  },
  {
    id: 'cetatea-soroca', name: 'Cetatea Soroca', theme: 'cetati', km: 155, lat: 48.1613, lon: 28.3050, tile: 'soroca', seed: 57, model: 'soroca',
    line: 'Cetate rotundă de piatră pe malul Nistrului, ridicată între 1543 și 1546.',
    facts: ['Atestată prima dată la 12 iulie 1499, în vremea lui Ștefan cel Mare.', 'Refăcută în piatră sub Petru Rareș, în mod tradițional între 1543 și 1546.', 'Un cerc perfect de 37,5 m, cu cinci turnuri: patru rotunde și unul de poartă.', 'Restaurată în 2013–2015, redeschisă la 19 mai 2015.'],
    season: 'Aprilie–octombrie.',
    story: 'Cetatea păzea unul dintre puținele vaduri ale Nistrului, într-un lanț de cetăți care mai cuprindea Hotinul, Orheiul, Tighina și Cetatea Albă. Sub temeliile de piatră, arheologii au găsit urmele unei cetăți mai vechi, de lemn și pământ.',
  },
  {
    id: 'lumanarea-recunostintei', name: 'Lumânarea Recunoștinței', theme: 'cetati', km: 155, lat: 48.1372, lon: 28.3048, tile: 'river', seed: 58, model: 'lumanarea',
    line: 'Un monument de 29,5 m deasupra Nistrului, la care urci pe aproape 600 de trepte.',
    facts: ['Inaugurată la 27 martie 2004.', 'Are 29,5 m înălțime și o capelă mică înăuntru.', 'Spre ea urcă de la Nistru aproape 600 de trepte.'],
    season: 'Aprilie–octombrie; noaptea lumânarea e luminată și se vede de pe râu.',
    story: 'Scriitorul Ion Druță, care a gândit monumentul, l-a numit la început „Badea Mior”, în cinstea autorului anonim al „Mioriței” și a tuturor celor care au păstrat limba și istoria. Druță a fost înmormântat lângă monument în 2023, după dorința sa.',
  },
  // ── Natură ──
  {
    id: 'dealul-balanesti', name: 'Dealul Bălănești', theme: 'natura', km: 80, lat: 47.2169, lon: 28.0833, tile: 'hill', seed: 91, model: null,
    line: 'Cel mai înalt punct al Republicii Moldova: 429,5 m.',
    facts: ['Cel mai înalt punct al țării, la 429,5 m (unele surse rotunjesc la 430 m).', 'În 2021, o familie din sat a ridicat o cruce de aproape 10 m lângă vârf.', 'În jurul Nisporenilor sunt 48 km de trasee marcate, deschise în 2022.'],
    season: 'Mai–iunie și septembrie–octombrie.',
    story: 'Un film postat de un vizitator, care se plângea că cel mai înalt punct al țării nu are niciun semn, l-a făcut pe un fiu al satului, plecat în Irlanda, să deseneze o cruce. Familia lui a ridicat-o în sat.',
  },
  {
    id: 'rezervatia-codrii', name: 'Rezervația Codrii', theme: 'natura', km: 45, lat: 47.1118, lon: 28.3624, tile: 'forest', seed: 37, model: null,
    line: 'Prima rezervație naturală a Moldovei, cu păduri de stejar, gorun și fag.',
    facts: ['Creată la 27 septembrie 1971: prima rezervație naturală a țării.', 'Acoperă azi circa 5.177 ha, cu un nucleu strict protejat de circa 720 ha.', 'Circa 1.000 de specii de plante, 43 de mamifere și 145 de păsări.'],
    season: 'Aprilie–iunie pentru flora de primăvară; septembrie–octombrie.',
    story: 'Încă din 1926, naturaliștii basarabeni cereau ocrotirea pădurii dintre Căpriana și Lozova. Azi rezervația păzește păduri de stejar, gorun și fag la marginea lor estică și are un muzeu al naturii.',
  },
  {
    id: 'prutul-de-jos', name: 'Prutul de Jos și lacul Beleu', theme: 'natura', km: 215, lat: 45.5982, lon: 28.1224, tile: 'lake', seed: 19, model: null,
    line: 'Un lac rămas din limanul Dunării, unde se adună pelicanii.',
    facts: ['Rezervația a fost creată la 23 aprilie 1991.', 'Lacul Beleu: 628 ha, circa 5 km lungime și 2 km lățime.', 'Zonă umedă Ramsar din 2000 și rezervație a biosferei UNESCO din 2018.', 'Peste 220 de specii de păsări, 47 în Cartea Roșie a Moldovei.'],
    season: 'Aprilie–mai și septembrie–octombrie, pentru migrație.',
    story: 'Pe lac se adună colonii de sute, uneori mii de pelicani, alături de egrete și cormorani. Beleul era hrănit odinioară de revărsările Prutului și ale Dunării; azi apa Prutului intră prin două canale.',
  },
  {
    id: 'defileul-duruitoarea', name: 'Defileul Duruitoarea', theme: 'natura', km: 200, lat: 47.8704, lon: 27.2658, tile: 'gorge', seed: 77, model: null,
    line: 'Un defileu prin recifele unei mări vechi și o peșteră locuită în Paleolitic.',
    facts: ['Monument al naturii, protejat din 1962, pe 40 ha.', 'Recife din lanțul Toltrelor Prutului, formate într-o mare de acum 20–12 milioane de ani.', 'Peștera, descoperită în 1958, are cele mai vechi straturi paleolitice din Moldova.'],
    season: 'Mai–octombrie.',
    story: 'Vânătorii din epoca glaciară locuiau în peșteră și vânau cai, zimbri, reni și mamuți. Pârâiașul pe care localnicii îl numesc „Duruita” a tăiat defileul, iar zgomotul lui a dat numele locului.',
  },
  {
    id: 'parcul-taul', name: 'Parcul Țaul', theme: 'natura', km: 210, lat: 48.2055, lon: 27.6715, tile: 'lake', seed: 83, model: null,
    line: 'Un parc dendrologic de 46 ha, plantat între 1900 și 1904.',
    facts: ['Întemeiat de bancherul Andrei Pommer; proiectat de Ippolit Vladislavski-Padalka.', 'Peste 200 de specii lemnoase plantate; circa 150 au supraviețuit.', 'Protejat ca monument de arhitectură peisageră din 1956.'],
    season: 'Mai pentru flori; octombrie pentru culori.',
    story: 'Pommer, bancher din Sankt Petersburg, s-a căsătorit cu Alexandra, fiica boierului basarab Ioan C. Bogdan, și își petrecea verile la Țaul. În partea de sus a parcului stă un conac cu două turnuri, iar jos, în vale, un lac.',
  },
  // ── Sate și cultură ──
  {
    id: 'butuceni', name: 'Butuceni', theme: 'sate', km: 55, lat: 47.3018, lon: 28.9673, tile: 'village', seed: 52, model: null,
    line: 'Satul de piatră de sub Orheiul Vechi, cu porți vechi și case-muzeu.',
    facts: ['Satul e atestat documentar în 1616.', 'Se află în rezervația Orheiul Vechi, pe malul Răutului.', 'Are două muzee: o gospodărie țărănească și „Casa Meșterilor”, într-o casă din 1931.'],
    season: 'Aprilie–octombrie.',
    story: 'În casa etnografică a satului, streașina se sprijină pe stâlpi de piatră cu capiteluri sculptate în formă de coarne de berbec. Între 1920 și 1950, meșterii din Butuceni, Trebujeni și Morovaia duceau acest stil de case de piatră și în satele vecine.',
  },
  {
    id: 'comrat', name: 'Comrat și cultura găgăuză', theme: 'sate', km: 100, lat: 46.2998, lon: 28.6572, tile: 'village', seed: 95, model: null,
    line: 'Capitala Găgăuziei, cu limba, bucătăria și obiceiurile ei.',
    facts: ['Capitala unității teritoriale autonome Găgăuzia, cu statut special din 1994.', 'Numele apare într-un document din 27 mai 1443; orașul socotește 1789 anul întemeierii.', 'Catedrala Sfântul Ioan Botezătorul este din 1840.', 'Găgăuzia are trei limbi oficiale: română, găgăuză și rusă.'],
    season: 'Aprilie–octombrie; degustările de mâncare și vin, tot anul.',
    story: 'Găgăuzii sunt un popor de limbă turcică și tradiție creștin-ortodoxă. O explicație leagă numele Comratului de cuvintele turcice „kömür at”, un cal murg, iar pe stema orașului apare un cal.',
  },
  {
    id: 'manuc-bei', name: 'Conacul lui Manuc Bei', theme: 'sate', km: 35, lat: 46.8256, lon: 28.5822, tile: 'castle', seed: 79, model: null,
    line: 'Palatul unui negustor și diplomat armean, la Hâncești.',
    facts: ['Manuc Bei a cumpărat moșia de la Hâncești în aprilie 1816.', 'Palatul a fost construit în 1858–1861; castelul de vânătoare, în 1881.', 'Complexul a fost restaurat într-un proiect încheiat în decembrie 2015.'],
    season: 'Aprilie–octombrie; castelul de vânătoare e închis pentru restaurare.',
    story: 'Hanul lui Manuc din București este locul unde s-a semnat Tratatul de la București din 1812. Manuc Bei plănuia un oraș-port la Dunăre, Alexandropol, și și-a mutat familia de la Brașov la Hâncești cu 90 de cai închiriați.',
  },
  // ── Oraș ──
  {
    id: 'chisinau', name: 'Chișinău', theme: 'oras', km: 0, lat: 47.0247, lon: 28.8326, tile: 'city', seed: 3, model: null,
    line: 'Capitala, atestată la 17 iulie 1436, de unde pleacă toate tururile noastre.',
    facts: ['Atestat documentar la 17 iulie 1436; în 2026 se împlinesc 590 de ani.', 'Catedrala „Nașterea Domnului” a fost construită în 1830–1836.', 'Arcul de Triumf a fost ridicat în 1840.', 'Hramul orașului este la 14 octombrie.'],
    season: 'Aprilie–iunie și septembrie–octombrie.',
    story: 'Portalul turistic al orașului spune că Arcul a fost construit ca să țină marele clopot al catedralei, turnat din tunuri turcești, care nu încăpea în clopotniță. Hrisovul original din 1436 se păstrează la Arhiva Centrală a Actelor Vechi din Varșovia.',
  },
];

export const destinationById = (id) => DESTINATIONS.find((d) => d.id === id) || null;
export const kmLabel = (d) => (d.km ? `${d.km} km din Chișinău` : 'Punctul de plecare');
