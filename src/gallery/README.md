# Gallery folders

Put photos and videos in subfolders right here:

```text
src/gallery/
  austria-2026/
    mountain.jpg
    lake.webp
    evening.mp4
  sketches/
    notebook.png
```

Each subfolder automatically becomes a page at `/gallery/<folder>/` with a responsive grid and lightbox viewer.

Supported formats:
- Images: `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif`, `.svg`
- Videos: `.mp4`, `.webm`, `.mov`, `.m4v`, `.ogv`

Optional metadata: add a `folder.json` file inside any folder to customize its title, description, or cover image:

```json
{
  "title": "Austria 2026",
  "description": "Mountains, trains, and quiet evenings.",
  "cover": "mountain.jpg"
}
```
