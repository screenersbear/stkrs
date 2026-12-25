// THE WORDS EACH SHELF GOES BY (ui/logic/sort.mjs), in English and Spanish, without accents. strong: a word that means
// this shelf and hardly anything else. words: a word that usually does. weak: an everyday word ("set", "light") that
// only tips the balance. A phrase counts as one word.
const list = (text) => text.split(',').map((w) => w.trim()).filter(Boolean);

export const SHELF_WORDS = Object.freeze({
  'Clients & calls': {
    strong: list('client, clients, invoice, invoices, deposit, contract, inquiry, w9, cliente, clientes, factura, contrato, presupuesto, cotizacion'),
    words: list(`call, called, booking, booked, quote, rate, rates, brief, agency, campaign, deliver, delivery, delivers, deadline, meeting, email,
      follow up, reply, budget, usage, retouch, retouching, selects, proposal, pitch, payment, paid, unpaid, late on, net 30, half day, full day, day rate,
      headshots, headshot, wedding, producer, art buyer, zoom, finals, gallery link, estimate, licensing, reschedule, moved to, llamar, llamada, reunion, cobrar, pago, firmar, entrega`),
    weak: list('book, chase, sent, send, files, needs, wants, call sheet, said yes, correo'),
  },
  'Shoots & looks': {
    strong: list('shoot, shoots, reshoot, moodboard, mood board, casting, lighting, golden hour, shot list, lookbook, location scout, backdrop, strobe, wardrobe, mua, sesion de fotos'),
    words: list(`model, models, talent, lens, location, pose, poses, styling, stylist, portrait, portraits, prop, props, gel, gels, flash, camera, film stock,
      actor, actors, scene, character, makeup, call sheet, silhouette, double exposure, low angle, diffuser, softbox, reflector, godox, profoto, tripod,
      window light, backlight, shadow, reflections, grain, 35mm, 50mm, 85mm, rooftop, sunset, scout, mirror, retrato, retratos, modelo, luz de la tarde, fotografiar, vestuario, locacion`),
    weak: list('light, set, studio, look, dress, wind, wide, profile, luz, foto, fotos, estudio'),
  },
  Video: {
    strong: list('video, videos, reel, reels, youtube, tiktok, b-roll, broll, footage, vlog, bts, behind the scenes, voiceover, subtitles, color grade, slow mo, timelapse, prores'),
    words: list('film, edit, cut, script, trailer, resolve, episode, intro, hook, export, 4k, 120fps, 60fps, premiere, storyboard, grabar, guion, pelicula, editar'),
    weak: list('vertical, sec, song, clip, clips'),
  },
  Writing: {
    strong: list('newsletter, manifesto, essay, substack, artist statement, documenting fictions, poem, poems, dear reader, op-ed, boletin, ensayo, poema'),
    words: list(`post, caption, captions, blog, article, write, writing, rewrite, statement, chapter, quote, headline, interview, opening line, subject line,
      subject lines, story, stories, draft, paragraph, about page, bio, title ideas, issue, foreword, escribir, carta, cuento, articulo, entrevista`),
    weak: list('thread, line, words, read, reader'),
  },
  Apps: {
    strong: list('app, apps, bug, bugs, mockup, github, github.com, claude, stkrs, bandwagon, login, website, onboarding, push notifs, notifications, dark mode, aplicacion'),
    words: list('feature, button, mother, hub, code, screen, shortcut, site, crash, crashes, swipe, icon, font, upload, wifi, api, widget, server, update the app, contact form, sync, pantalla, boton'),
    weak: list('page, phone, ipad, menu, link'),
  },
  'Lists & errands': {
    strong: list('groceries, grocery, errand, errands, todo, to do, pharmacy, laundry, dentist, costco, shopping list, dry cleaning, vet, oil change, supermercado, farmacia, dentista, mandados'),
    words: list(`buy, pick up, return, order, pay, milk, eggs, bread, coffee, bank, renew, cancel, insurance, tax, taxes, accountant, rent, bill, bills,
      appointment, license, licence, passport, doctor, flights, flight, hotel booking, tires, registration, birthday, bday, flowers, packing, vacuum, batteries, sd cards,
      comprar, leche, pan, huevos, jabon, pagar, recoger, renovar, cita, banco, impuestos, alquiler, medico, cumpleanos`),
    weak: list('dog, food, lab, card, prints, things to do'),
  },
});
