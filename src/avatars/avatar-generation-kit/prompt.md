# ML Blog Avatar — reusable prompt v1
Attach reference.jpg every time. Treat it as the visual style reference, not a character sheet to copy verbatim.

## Character brief (replace only this section)
- Name: {{name}}
- Presentation: {{gender_style}}
- Hair: {{hair_style_and_color}}
- Clothing: {{outfit}}
- Accessories: {{accessories}}
- Circle color: {{background_color}}

## Fixed generation prompt
Create ONE original front-facing chibi pixel-art researcher avatar for ML Blog, matching the attached reference's visual language. Square canvas, centered head and upper torso, large head, small shoulders, simple vertical dark pixel eyes, tiny warm smile, subtle peach blush. Hair with stepped contours and a few restrained blocks of shading. Dark warm charcoal/brown outlines around the character only. Muted warm browns, cream, sage, dusty blue, soft lavender; limited palette, no neon. Clothing and accessories should be readable at small profile-icon sizes. Aim for a 64x64 logical pixel grid, enlarged with nearest-neighbor sampling; crisp square pixels, not smooth vector art. Use a single solid pastel circular backdrop, centered, with no outer stroke, rim, white halo or shadow. Keep the head fully inside the circle, with the upper torso naturally cropped at the lower circle edge. Outside the circle must be transparent. No text, watermark, labels, extra objects or additional characters. Match the reference proportions, outline weight and restrained shading rather than inventing a new style. Output one square PNG, not a collage. If transparency is unavailable, fill the outside with the exact same pastel color as the inside; the postprocessor will apply the circular mask. Do not put a checkerboard into the image itself.

## Negative constraints
No 3D, photorealism, gradients, glossy anime eyes, vector-smooth character contours, thick circular border, floating stickers, pets unless explicitly requested, or cropped head.

## Batch workflow
Generate each character separately using the same reference and fixed prompt. Save as raw/<name>.png. Use a square crop in which the intended circle fills the canvas; if not, crop manually before processing. Run the Python script. Inspect the output on light and dark backgrounds before publishing.
