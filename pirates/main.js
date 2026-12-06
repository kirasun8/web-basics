const API_URL = "https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=pageimages&pithumbsize=500&titles=";

const CAST = [
  {
    wikiTitle: "Javier Bardem",
    name: "Хав'єр Бардем",
    role: "Капітан Армандо Салазар",
    birthday: "1969-03-01",
  },
  {
    wikiTitle: "Ian McShane",
    name: "Ієн МакШейн",
    role: "Чорна Борода",
    birthday: "1942-09-29",
  },
  {
    wikiTitle: "Penélope Cruz",
    name: "Пенелопа Крус",
    role: "Анжеліка",
    birthday: "1974-04-28",
  },
  {
    wikiTitle: "Jack Davenport",
    name: "Джек Девенпорт",
    role: "Джеймс Норрінгтон",
    birthday: "1973-03-01",
  },
  {
    wikiTitle: "Kevin McNally",
    name: "Кевін Макнеллі",
    role: "Джошамі Гіббс",
    birthday: "1956-04-27",
  },
  {
    wikiTitle: "Bill Nighy",
    name: "Білл Наї",
    role: "Деві Джонс",
    birthday: "1949-12-12",
  },
  {
    wikiTitle: "Keira Knightley",
    name: "Кіра Найтлі",
    role: "Елізабет Свонн",
    birthday: "1985-03-26",
  },
  {
    wikiTitle: "Orlando Bloom",
    name: "Орландо Блум",
    role: "Вілл Тернер",
    birthday: "1977-01-13",
  },
  {
    wikiTitle: "Geoffrey Rush",
    name: "Джеффрі Раш",
    role: "Капітан Гектор Барбосса",
    birthday: "1951-07-06",
  },
  {
    wikiTitle: "Johnny Depp",
    name: "Джонні Депп",
    role: "Капітан Джек Спарроу",
    birthday: "1963-06-09",
  },
  {
    wikiTitle: "Brenton Thwaites",
    name: "Брентон Твейтс",
    role: "Генрі Тернер",
    birthday: "1989-08-10",
  },
  {
    wikiTitle: "Kaya Scodelario",
    name: "Кая Скоделаріо",
    role: "Каріна Сміт",
    birthday: "1992-03-13",
  },
  {
    wikiTitle: "Jonathan Pryce",
    name: "Джонатан Прайс",
    role: "Губернатор Везербі Свонн",
    birthday: "1947-06-01",
  },
  {
    wikiTitle: "Naomie Harris",
    name: "Наомі Гарріс",
    role: "Тіа Дальма (Каліпсо)",
    birthday: "1976-09-06",
  },
  {
    wikiTitle: "Àstrid Bergès-Frisbey",
    name: "Астрід Берже-Фрісбі",
    role: "Сирена",
    birthday: "1986-05-26",
  },
  {
    wikiTitle: "Sam Claflin",
    name: "Сем Клафлін",
    role: "Філіп Свіфт",
    birthday: "1986-06-27",
  },
];

const list = document.getElementById("list");
const status = document.getElementById("status");
const loadMoreBtn = document.getElementById("load-more");

const STEP = 4;
let loadedActors = [];
let visibleCount = 0;

/**
 * @param {{ name: string, role: string, birthday: string, image: string }} actor
 */
function addCard(actor) {
  if (!list) return;

  const card = document.createElement("li");
  card.className = "card";

  if (actor.image) {
    const picture = document.createElement("img");
    picture.src = actor.image;
    picture.alt = actor.name;
    card.append(picture);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "placeholder";
    placeholder.textContent = "No picture";
    card.append(placeholder);
  }

  const name = document.createElement("h2");
  name.className = "name";
  name.textContent = actor.name;

  const role = document.createElement("p");
  role.className = "kind";
  role.textContent = actor.role;

  const birthday = document.createElement("p");
  birthday.className = "kind";
  birthday.textContent = `Дата народження:\n${actor.birthday}`;

  card.append(name, role, birthday);
  list.append(card);
}
function renderNextBatch() {
    const nextActors = loadedActors.slice(visibleCount, visibleCount + STEP);
    for (const actor of nextActors) {
        addCard(actor);
    }
    visibleCount += nextActors.length;

    if (loadMoreBtn) {
        loadMoreBtn.hidden = visibleCount >= loadedActors.length;
    }
}

if (loadMoreBtn) {
    loadMoreBtn.addEventListener("click", renderNextBatch);
}

async function loadActors() {
  if (!status) return;

  try {
    const titles = CAST.map((actor) => actor.wikiTitle).join("|");
    const response = await fetch(`${API_URL}${encodeURIComponent(titles)}`);
    if (!response.ok) throw new Error(`status ${response.status}`);

    const body = await response.json();
    const pages = Object.values(body?.query?.pages || {});

    /** @type {Record<string, string>} */
    const normalizedMap = {};
    for (const item of body?.query?.normalized || []) {
      normalizedMap[item.from] = item.to;
    }

    /** @type {Record<string, string>} */
    const redirectMap = {};
    for (const item of body?.query?.redirects || []) {
      redirectMap[item.from] = item.to;
    }

    loadedActors = CAST.map((actor) => {
        const normalizedTitle =
        normalizedMap[actor.wikiTitle] || actor.wikiTitle;
      const finalTitle = redirectMap[normalizedTitle] || normalizedTitle;
      const page = pages.find((p) => p.title === finalTitle);
      const imageUrl = page?.thumbnail?.source || "";

      return {
        name: actor.name,
        role: actor.role,
        birthday: actor.birthday,
        image: imageUrl,
      };
    });
    
    renderNextBatch();
    status.hidden = true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    status.textContent = `Could not load the actors: ${message}`;
    status.className = "error";
  }
}

loadActors();
