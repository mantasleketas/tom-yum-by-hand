# Tom Yum, By Hand

A first-person cooking lesson in the browser. You cook tom yum goong, clear or creamy, pad thai with prawns, or šaltibarščiai, the cold pink beetroot soup from Lithuania. A card suggests what to do next and explains why, but you are free to do things in any order. Pick up any bowl or pot, tip it, cut things wherever you like, and make a mess. When something goes wrong, the card shows the quickest way to fix it.

![The finished bowl](screenshots/finished-bowl.jpg)

![Chopping lemongrass](screenshots/chopping.jpg)

![Šaltibarščiai with mashed potato](screenshots/saltibarsciai.jpg)

| Washing hands | Creamy broth |
| --- | --- |
| ![Washing hands](screenshots/washing-hands.jpg) | ![The pot](screenshots/pot.jpg) |

## Run it

There is nothing to build. The game uses JavaScript modules, so it needs a small local web server; opening `index.html` directly will not work.

```
python -m http.server 8000
```

Then open <http://localhost:8000>. You need an internet connection, because three.js and the fonts load from the web.

## Controls

| Input | Action |
| --- | --- |
| Left click | Your left hand picks up or puts down what you point at, bowls and pots too |
| Right click | Your right hand does the same. It holds the cleaver, the ladle and the other tools, so with the cleaver it cuts |
| Hold | Tip a bowl, pour a bottle, tear, pound, stir, scrub. Move while you pour to pour a line. Keep holding and a bottle empties faster |
| Beetroot, egg or potato over the white bowl | Your hands peel it. After the first one there is a button to have the rest peeled for you |
| Hold on the grater and pull down | Grate. The beetroot lies wherever you point |
| Click a spill | Wipe it up with the tea towel from your apron |
| Click the glove box by the sink | Gloves on or off. Without them beetroot stains your fingers |
| Click the colander | Stand it in the sink, or hang it over a pot to keep the stock |
| Click an empty bottle or bowl | Swap it for a full one from under the table. Kefir and milk come from the fridge |
| Hold on food | Your left hand hangs over the pile. Let go to take a handful |
| Click the red or blue tap | Hot or cold, both together are warm. It runs until you turn it off. Hold a pot, bowl or the jug under it to fill it |
| Hold with the dish soap | Squeeze some into a bowl of water. It sinks to the bottom until something moves the water |
| Click a bowl of water with the scourer or sponge | Dip it. Hot and soapy water lifts grease, cold water hardly does |
| Click the fridge, or the Fridge button | Spare food in labelled tubs. Take one out, lift the lid, grab what you need and put the tub back |
| A job for two hands | What you were holding is put down first, by itself |
| E | Swap hands. With the cleaver and some food, cut the food in your hand. At the board, lift it and tip it over a bowl or a pot |
| Hold on a bowl with the cleaver | Chop in the bowl, or cut the food in your hand over it |
| Hold with the spatula in the wok | Scoop, turn and toss. Click to lift something out |
| Hold with the scourer | Rub old grease off the pots, the stove and the tray |
| Click the tin beside the small pot | Tasting spoons. When the water goes murky, tip it into the sink, rinse, refill and wash the spoons |
| Click the pressure cooker lid | Put it on, then hold to turn and lock it. Push the valve in the middle with a spoon, a ladle or a knife to let the steam out. It will not open under pressure |
| Hold with the masher | Mash the potatoes, or anything else in a bowl |
| Drag on the board | Push the pieces along with your hand or the cleaver. Let go over a bowl, or click one, and everything slides in |
| Scroll, or Z / X | Turn the food on the board, to cut it the other way |
| Q | Put it down, or step back |
| A / D or left / right | Walk along the table |
| W / S or up / down | Lean in over the pot or table, and back. S also steps back with whatever is on your ladle, strainer or knife |
| R, the Recipe button, or the sheet on the window sill | The handwritten recipe, held in your hand. Click to turn it over, scroll to bring it closer. The kitchen waits while you read |
| Hold still with the cleaver, or use the mortar | Smash. It takes a longer press on the board, the pestle is easier |
| Esc | Pause |

It also has touch controls for phones.

Every bottle, bowl and pot holds a real amount: the oil, fish sauce and dish soap are half a litre each. Whatever you pour stays where it lands, on the board, the table, the floor, the stove, in the sink or in another bowl. Oil floats on water, a full pot runs over the rim, and light food floats.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page, menu and styles |
| `main.js` | Start-up, input, on-screen text and the game loop |
| `lesson.js` | Everything your hands can do |
| `guide.js` | The suggestions, tasting and final verdict |
| `recipe.js` | The full recipe of each dish, on the screen and on paper |
| `grips.js` | How the hands hold each bowl and pot |
| `padthai.js` | The same for pad thai |
| `salti.js` | The same for šaltibarščiai |
| `beetplay.js` | Pressure cooking, peeling, grating, mashing and chilling |
| `beetfood.js` | Shapes and surfaces of the šaltibarščiai ingredients |
| `saltiware.js` | The pressure cooker lid, grater, masher, bottles and bowls |
| `wok.js` | What heat, oil and sauce do in the wok, and how noodles boil |
| `padfood.js` | Shapes and surfaces of the pad thai ingredients |
| `engine.js` | Hands, tools, camera, heat and cooking |
| `kitchen.js` | The room, pots, bowls and tools |
| `food.js` | Shapes and surfaces of the ingredients |
| `hands.js` | The hands |
| `body.js` | The chef's body and arms |
| `wear.js` | Knife marks, stains and grease you can clean |
| `soup.js` | Liquid, colour, oil, foam and bubbles in the pots |
| `liquids.js` | What every bowl, bottle and the sink holds, and how it looks |
| `pour.js` | Where poured liquid lands, what it does there and what runs over |
| `physics.js` | How ingredients fall, pile up and float |
| `render.js` | Lighting, shadows and focus |
| `sound.js` | Sound, generated in code |

## Recipe sources

- [Hot Thai Kitchen: tom yum goong](https://hot-thai-kitchen.com/tom-yum-goong)
- [Hot Thai Kitchen: creamy tom yum](https://hot-thai-kitchen.com/creamy-tom-yum)
- [Blue Elephant: phad thai with prawns](https://blueelephant.com/recipes/phad-thai-with-prawns/). Their page uses a ready-made sauce, so the tamarind sauce in the lesson is the traditional one.
- [Go Vilnius: šaltibarščiai](https://www.govilnius.lt/coolest-way-to-start-summer-vilnius-pink-soup-fest-), [LRT: tips from a food expert](https://www.lrt.lt/en/news-in-english/19/2577461/making-and-savouring-lithuania-s-iconic-pink-soup-tips-from-a-food-expert) and [EU-Conexus recipe (PDF)](https://www.eu-conexus.eu/wp-content/uploads/2021/03/recept-ig_fb-Saltibarsciai.pdf)
- [Letty's Kitchen: beets in a pressure cooker](https://www.lettyskitchen.com/how-to-cook-beets-pressure-cooker/)

Built with [three.js](https://threejs.org).
