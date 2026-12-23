# Tom Yum, By Hand

A first-person cooking lesson in the browser. You cook one pot of tom yum goong in 15 guided steps, clear or creamy, and each step explains why it is done.

![The finished bowl](screenshots/finished-bowl.jpg)

| Tearing a makrut leaf | Cooking the prawns |
| --- | --- |
| ![Makrut leaf](screenshots/makrut-leaf.jpg) | ![The pot](screenshots/pot.jpg) |

## Run it

There is nothing to build. The game uses JavaScript modules, so it needs a small local web server; opening `index.html` directly will not work.

```
python -m http.server 8000
```

Then open <http://localhost:8000>. You need an internet connection, because three.js and the fonts load from the web.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Look around, pick up and use things |
| Hold and drag | Peel, tear, pound, stir and pour |
| A / D or left / right | Walk along the table |
| W / S or up / down | Lean in over the pot or table, and back |
| Esc | Pause |

It also has touch controls for phones.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page, menu and styles |
| `main.js` | Start-up, input, on-screen text and the game loop |
| `lesson.js` | The 15 cooking steps |
| `engine.js` | Hands, tools, camera, heat and cooking |
| `kitchen.js` | The room, pots, bowls and tools |
| `food.js` | Shapes and surfaces of the ingredients |
| `hands.js` | The hands |
| `soup.js` | Liquid, colour, oil, foam and bubbles |
| `physics.js` | How ingredients fall, pile up and float |
| `render.js` | Lighting, shadows and focus |
| `sound.js` | Sound, generated in code |

## Recipe sources

- [Hot Thai Kitchen: tom yum goong](https://hot-thai-kitchen.com/tom-yum-goong)
- [Hot Thai Kitchen: creamy tom yum](https://hot-thai-kitchen.com/creamy-tom-yum)

Built with [three.js](https://threejs.org).
