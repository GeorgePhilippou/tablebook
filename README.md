# Table Book by Tracy Darlington

[Open Table Book](https://georgephilippou.github.io/tablebook/)

In Safari on iPhone, use **Share → Add to Home Screen**. In Chrome on Android, use **Install** from the menu.

Use **Add recipe → Import from link** to review the ingredients, steps and cover, then save the recipe. Table Book picks an illustration based on the recipe title and category. You can use your own photo instead, before saving or later under **Edit recipe**. Recipes and photos stay on the device where they are saved.

## Request and publish custom cover art

Open a saved recipe that has a public source link and choose **Request an illustration**. Share or copy the title and link to whoever makes the covers. Table Book includes only those two fields in the request.

To publish a custom illustration for that recipe:

1. Generate a 3:2 JPEG of the actual dish in the style below. Give the image a new filename beginning with `custom-cover-` and ending in `.jpg`, using lowercase letters, digits and hyphens.
2. Place the JPEG in `assets/` and add a single entry to the array in `covers.json`, with the public recipe link from the request and a short alt description.

   ```json
   {
     "sourceUrl": "https://example.com/recipes/my-dish/",
     "image": "assets/custom-cover-my-dish.jpg",
     "alt": "Block-print illustration of the finished dish"
   }
   ```

3. Publish both files together on the GitHub Pages branch. Existing copies of a matching recipe pick up the cover when Table Book is next opened online. If a cover needs revision, give the new image a different filename and update its entry. An uploaded photo takes precedence.

The catalogue and JPEGs are public on GitHub Pages. Publish artwork for public recipe links and keep personal information out of those files.

## Automatic cover art

The built-in image generation tool created these five reusable illustrations. The shared prompt called for a single landscape 3:2 category cover for a family cookbook, in the flat, handmade block print and coloured-pencil style of the original salmon and lamb cards. It specified irregular dark olive ink hatching, flat overlapping shapes, softly mottled uncoated paper and slight hand-print imperfections. It called for an overhead still life with breathing room on all edges and excluded photography, gradients, dimensional lighting, text, framing, characters and logos.

| Cover | Subject and palette |
| --- | --- |
| [Baking](assets/cover-baking.jpg) | A ceramic bowl with flour, a wooden rolling pin, a few wheat stalks and a checked cotton towel. Restrained burnt ochre and sienna on faded golden-yellow paper. |
| [Vegetables](assets/cover-garden.jpg) | Fresh produce still life with red tomato on the vine, eggplant, a leafy stem and a carrot on a plain ceramic plate. Terracotta and muted forest green on pale warm olive paper. |
| [Seafood](assets/cover-seafood.jpg) | Two whole small silvery-blue fish on an oval cream plate, with one lemon wedge and short branches of dill. Faded powder blue ground, Mediterranean coastal palette, ink in deep blue-green. |
| [Meat and poultry](assets/cover-roasting.jpg) | Overhead dark terracotta roasting dish with a short sprig of rosemary, a few coarse grains of salt, a small dish of cooking oil, and a narrow striped kitchen towel. Suggests roasting meat and poultry without depicting a specific meat dish. Muted clay-red and sage on warm off-white paper. |
| [General cookbook](assets/cover-pantry.jpg) | A simple empty green ceramic mixing bowl with a slightly rustic wooden spoon and a sprig of thyme on hand-printed ochre and cream ticking. Understated cozy cookbook default cover on soft warm cream paper. |
