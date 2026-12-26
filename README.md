# Donmigos Pizza

Build a pizza from the crust up. Drag sauces and toppings onto the dough, then bake and slice it.

## Run

```bash
npm start
```

Open http://127.0.0.1:4174/

## Flow

1. Open the box on the landing table.
2. Choose 10″, 12″, or 14″.
3. Drag a squeeze bottle across the dough, or tap Add swirl.
4. Click or drag toppings. Add 3 drops three portions. Remove piece takes one off.
5. Click or drag sides and drinks onto the table beside the box.
6. Preview baked, read the receipt, slice the pizza, and add the order to the bag.

## Deploy to Vercel

Import this repository in Vercel as a Git project on the `main` branch. The
committed `vercel.json` sets Framework Preset to Other, Build Command to
`npm run build`, Install Command to `npm ci`, and Output Directory to
`dist`. Use the repository root; no environment variables are required.
Node.js 24.x is specified in `package.json`.

Before deploying, run:

```bash
npm ci
npm run build
python3 -m http.server 4174 --directory dist
```

The build checks referenced local files and JavaScript syntax and copies
the original static site, images and fonts into `dist`. The interface is a
front-end demo; the bag and pricing do not submit real orders or payments.
