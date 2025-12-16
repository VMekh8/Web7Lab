<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Варіант 15 — Анімація + логування</title>

  <link rel="stylesheet" href="css/main.css" />
</head>
<body>
  <div class="page">
    <aside class="left">
      <section class="block block-1">
        <h2>Інноваційні Технології</h2>
        <p>Досліджуємо майбутнє разом з передовими технологічними рішеннями, що змінюють наш світ.</p>

        <div class="navigation">
          <h2>Навігація</h2>
          <ul>
            <li><a href="index.php" class="active">Головна</a></li>
            <li><a href="about.html">Про нас</a></li>
            <li><a href="technologies.html">Технології</a></li>
            <li><a href="projects.html">Проекти</a></li>
            <li><a href="contact.html">Контакти</a></li>
          </ul>
        </div>
      </section>

      <section class="block block-4">
        <h3>Блок 4</h3>
        <p>Керування анімаційним об’єктом.</p>

        <button id="btnPlay" class="btn btn-primary" type="button">play</button>
      </section>
    </aside>

    <div class="divider" aria-hidden="true"></div>

    <section class="right">
      <header class="block block-2">
        <div class="chip chip-x">x</div>
        <h1>Революція в світі технологій</h1>
        <div class="number">2</div>
      </header>

      <main class="block block-3" id="block3">
        <h2>Ласкаво просимо до світу інновацій</h2>
        <p>Тут був контент практикуму №1/№3. Після натискання play він тимчасово прибирається і замінюється робочим полем.</p>
      </main>

      <footer class="block block-5">
        <div class="chip chip-y">y</div>

        <div class="block5-content">
          <h3>Зв'яжіться з нами</h3>
          <p>Контактна інформація: info@techfuture.ua | +380 44 123-45-67</p>
        </div>

        <div class="block5-sidebar">
          <h2>Інновації сьогодні</h2>
        </div>
      </footer>
    </section>
  </div>

  <script src="js/app.js"></script>
</body>
</html>
