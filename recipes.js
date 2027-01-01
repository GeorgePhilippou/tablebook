const starters = [
  {
    id: 'parmesan-salmon',
    title: 'Parmesan-crusted salmon',
    description: 'Golden panko and parmesan, fresh dill, and a lemon cream sauce.',
    category: 'Fish',
    time: '40 min',
    servings: '6–8',
    image: 'assets/salmon.jpg',
    imageAlt: 'Block-print style illustration of baked salmon with dill and lemon wedges',
    sourceName: 'Nagi Maehashi · RecipeTin Eats',
    sourceUrl: 'https://www.recipetineats.com/baked-parmesan-crusted-salmon-with-lemon-cream-sauce/',
    ingredients: [
      { name: 'Salmon', items: ['1 side of salmon (1–1.4 kg), pin bones removed', '3–4 tbsp Dijon mustard'] },
      { name: 'Parmesan crumb', items: ['50 g panko breadcrumbs (1 cup)', 'Oil spray', '50 g melted butter', '⅓ cup pre-grated Parmesan, or ½ cup freshly grated', '2 tbsp finely chopped parsley', '2 tbsp finely chopped dill', 'Zest of 1 lemon', '½ tsp salt', 'Black pepper'] },
      { name: 'Lemon cream sauce', items: ['30 g butter', '1 finely chopped shallot', '1¼ cups dry white wine, fish stock or chicken stock', '1½ cups double or heavy cream', '1 tbsp Dijon mustard', '2½ tbsp lemon juice, plus more to taste', '½ tsp sugar', 'Salt and pepper'] },
      { name: 'To serve', items: ['Watercress', 'Lemon wedges', 'Fresh dill'] }
    ],
    steps: [
      { title: 'Heat the oven', text: 'Take the salmon out of the fridge. Set the oven to 200°C conventional (180°C fan).', cue: '200°C · 180°C fan' },
      { title: 'Toast the panko', text: 'Spread the panko on a tray, coat with oil spray and bake until pale gold, about 3–5 minutes. Tip straight into a bowl.', minutes: 3 },
      { title: 'Make the crust', text: 'Stir the melted butter into the panko. Mix in the Parmesan, herbs, zest, salt and pepper. Foil-line the tray, lay the salmon on it, spread Dijon over the fish and scatter the crumb on top.' },
      { title: 'Bake the salmon', text: 'Bake for about 20 minutes. Check the thickest part for doneness, as timing depends on the thickness and starting temperature.', minutes: 20 },
      { title: 'Reduce the sauce base', text: 'While the fish bakes, melt the sauce butter over medium-high heat. Soften the shallot for 2 minutes. Add the wine or stock and boil until about one-quarter remains, roughly 5 minutes.', minutes: 5 },
      { title: 'Finish the lemon sauce', text: 'Lower to medium heat. Stir in cream, sugar, salt and pepper, then lemon juice and Dijon. Simmer 2–3 minutes. Taste for seasoning and let stand for about 10 minutes to thicken.' },
      { title: 'Plate and serve', text: 'Use a spatula to free the fish from the foil. Use the foil to move it to a platter of watercress, then slide the foil out. Serve with dill, lemon wedges and the sauce on the side.' }
    ]
  },
  {
    id: 'lamb-cutlets',
    title: 'Lamb cutlets in red sauce',
    description: 'Slow-baked cutlets in a blended tomato, lemon and herb sauce.',
    category: 'Meat',
    time: 'About 2½ hr cooking',
    image: 'assets/lamb.jpg',
    imageAlt: 'Block-print style illustration of lamb cutlets in red sauce, an artist’s impression',
    sourceName: 'The Real Greek Chef · Instagram',
    sourceUrl: 'https://www.instagram.com/reel/CssxhZlABQ3/?hl=en',
    alternateUrl: 'https://www.facebook.com/therealgreekchef/videos/lamb-cutlets-in-red-sauce-cooked-in-the-oven-full-recipe-and-method-in-the-video/818052556657098/',
    alternateName: 'Facebook video',
    quantityNote: 'The chef gives the juice of 1 lemon. The reel shows the other ingredients going in by eye, so most quantities are left open.',
    ingredients: [
      { name: 'Lamb', items: ['Lamb cutlets or chops, bone-in'] },
      { name: 'Red sauce', items: [
        'Olive oil', 'Sliced red onion', 'Garlic', 'Lemon thyme', 'Rosemary',
        'Chopped fresh tomatoes', 'Black pepper', 'Salt', 'Oregano', 'Chicken stock',
        'Lemon zest', 'Juice of 1 lemon', 'White wine', 'Honey'
      ] }
    ],
    steps: [
      { title: 'Start the sauce', text: 'Heat the olive oil in a frying pan. Add the sliced onion, garlic, lemon thyme and rosemary. Fry briefly, then add the chopped fresh tomatoes.' },
      { title: 'Season and simmer', text: 'Add pepper, salt, oregano and chicken stock. Stir in lemon zest, the juice of 1 lemon, white wine and honey. Let everything cook together for about 10 minutes.', minutes: 10 },
      { title: 'Blend and assemble', text: 'Blend the sauce until smooth. Line a baking dish with baking paper and pour in about half the sauce. Arrange the raw cutlets over it, then pour the remaining sauce over the lamb.' },
      { title: 'Cover and slow-bake', text: 'Lay a sheet of damp baking paper over the cutlets. Bake covered at 180°C for about 2 hours.', cue: '180°C · covered', minutes: 120 },
      { title: 'Uncover and brown', text: 'Remove the baking paper and roast uncovered for another 15 minutes. For the final browning, the chef uses 220°C for about 5 minutes. Watch the colour closely.', cue: '220°C to brown', minutes: 15 },
      { title: 'Serve', text: 'Lift the cutlets out of the dish and spoon the red sauce over them.' }
    ]
  }
];
