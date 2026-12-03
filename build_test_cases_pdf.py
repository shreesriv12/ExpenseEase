from pathlib import Path
import re
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'docs' / '05_Testing' / 'Test_Cases.md'
OUTPUT = ROOT / 'Updated_Test_Cases.pdf'

def esc(text):
    return text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')

def parse_rows(lines):
    rows = []
    for line in lines:
        if line.startswith('|'):
            cells = [cell.strip() for cell in line.strip().strip('|').split('|')]
            if not all(re.fullmatch(r'[-: ]+', cell) for cell in cells):
                rows.append(cells)
    return rows

def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont('Helvetica', 7)
    canvas.setFillColor(colors.HexColor('#555555'))
    canvas.drawString(doc.leftMargin, 8 * mm, 'ExpenseEase | Test Case Plan')
    canvas.drawRightString(landscape(A4)[0] - doc.rightMargin, 8 * mm, f'Page {doc.page}')
    canvas.restoreState()

def main():
    rows = parse_rows(SOURCE.read_text(encoding='utf-8').splitlines())
    styles = getSampleStyleSheet()
    title = ParagraphStyle('title', parent=styles['Title'], fontName='Helvetica-Bold', fontSize=18, leading=22, alignment=1, spaceAfter=7)
    body = ParagraphStyle('body', parent=styles['BodyText'], fontSize=8.4, leading=10.2, spaceAfter=6)
    head = ParagraphStyle('head', parent=styles['BodyText'], fontName='Helvetica-Bold', fontSize=7.2, leading=8.5, textColor=colors.white, alignment=1)
    cell = ParagraphStyle('cell', parent=styles['BodyText'], fontSize=6.7, leading=8.1)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(str(OUTPUT), pagesize=landscape(A4), leftMargin=12*mm, rightMargin=12*mm, topMargin=13*mm, bottomMargin=15*mm, title='ExpenseEase Test Cases')
    data = [[Paragraph(esc(c), head) for c in rows[0]]]
    data += [[Paragraph(esc(c), cell) for c in row] for row in rows[1:]]
    widths = [13*mm, 28*mm, 23*mm, 62*mm, 63*mm, 31*mm, 17*mm, 25*mm]
    table = Table(data, colWidths=widths, repeatRows=1, hAlign='LEFT')
    table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#17365D')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('GRID', (0,0), (-1,-1), 0.3, colors.HexColor('#C9D5E5')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F5F8FC')]),
        ('LEFTPADDING', (0,0), (-1,-1), 3), ('RIGHTPADDING', (0,0), (-1,-1), 3),
        ('TOPPADDING', (0,0), (-1,-1), 3), ('BOTTOMPADDING', (0,0), (-1,-1), 3),
    ]))
    story = [Paragraph('ExpenseEase Test Cases', title), Paragraph('36 assigned test cases. Actual Result, Status, and Evidence are intentionally blank until each case is executed.', body), Spacer(1, 3), table]
    doc.build(story, onFirstPage=footer, onLaterPages=footer)

if __name__ == '__main__':
    main()
