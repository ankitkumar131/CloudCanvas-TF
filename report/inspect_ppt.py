from pptx import Presentation
import zipfile

prs = Presentation(r'D:\drive 1 1Local disk\#MCA notes\Sem 1\mini projects\Smart Stock Predictor.pptx')

z = zipfile.ZipFile(r'D:\drive 1 1Local disk\#MCA notes\Sem 1\mini projects\Smart Stock Predictor.pptx')
images = [n for n in z.namelist() if 'media' in n]
print('Images:', len(images))
for img in images[:10]:
    print(f'  {img} ({z.getinfo(img).file_size//1024}KB)')

for i, slide in enumerate(prs.slides):
    print(f'\n--- Slide {i+1} ---')
    for shape in slide.shapes:
        stype = str(shape.shape_type)
        print(f'  Shape: {stype}, name={shape.name}')
        if shape.has_text_frame:
            for p in shape.text_frame.paragraphs:
                t = p.text.strip()
                if t:
                    b = 'B' if (p.runs and any(getattr(r.font, 'bold', False) for r in p.runs)) else ' '
                    print(f'    [{b}] {t[:100]}')
        try:
            if hasattr(shape, 'image') and shape.image:
                print(f'    [IMAGE: {shape.image.content_type}, {len(shape.image.blob)//1024}KB]')
        except:
            pass
