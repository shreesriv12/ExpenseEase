from pathlib import Path
import sys
import fitz

source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('Verified_Git_Commit_History.pdf')
target = Path(sys.argv[2]) if len(sys.argv) > 2 else Path('tmp/pdfs/git-history-render')
target.mkdir(parents=True, exist_ok=True)
document = fitz.open(source)
for index, page in enumerate(document, 1):
    pixmap = page.get_pixmap(matrix=fitz.Matrix(1.8, 1.8), alpha=False)
    pixmap.save(target / f'page-{index}.png')
print(f'rendered {len(document)} pages')
