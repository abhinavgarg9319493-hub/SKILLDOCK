"""
Generate a simple .ico file for the AI Skill Hub app.
Creates a multi-size ICO with a lightning bolt / skill icon.
"""
import struct
import zlib
import io
import os

def create_png_bytes(size, bg_color, fg_color, text='⚡'):
    """Create a minimal PNG with colored background and centered icon."""
    # We'll use PIL if available, otherwise create a minimal valid PNG
    try:
        from PIL import Image, ImageDraw, ImageFont
        img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        # Draw rounded rectangle background
        margin = size // 10
        draw.rounded_rectangle(
            [margin, margin, size - margin, size - margin],
            radius=size // 5,
            fill=bg_color
        )
        # Draw lightning bolt symbol
        center = size // 2
        pts = [
            (center + size//8, margin + size//8),
            (center - size//16, center),
            (center + size//16, center),
            (center - size//8, size - margin - size//8),
            (center + size//8, center + size//16),
            (center - size//8, center + size//16),
        ]
        draw.polygon(pts, fill=fg_color)
        buf = io.BytesIO()
        img.save(buf, 'PNG')
        return buf.getvalue()
    except ImportError:
        # Fallback: minimal 1x1 valid PNG scaled
        return create_minimal_png(size, bg_color)

def create_minimal_png(size, color):
    """Create minimal valid PNG."""
    r, g, b, a = color
    # Header
    png_header = b'\x89PNG\r\n\x1a\n'
    
    def chunk(name, data):
        c = struct.pack('>I', len(data)) + name + data
        c += struct.pack('>I', zlib.crc32(name + data) & 0xFFFFFFFF)
        return c
    
    ihdr_data = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
    ihdr = chunk(b'IHDR', ihdr_data)
    
    # Create image data: solid color
    raw = b''
    for y in range(size):
        raw += b'\x00'  # filter type
        for x in range(size):
            raw += bytes([r, g, b])
    
    idat = chunk(b'IDAT', zlib.compress(raw))
    iend = chunk(b'IEND', b'')
    
    return png_header + ihdr + idat + iend

def create_ico(output_path):
    """Create a multi-size .ico file."""
    sizes = [256, 128, 64, 48, 32, 16]
    
    # Dark teal background, white lightning bolt
    bg = (15, 23, 42, 255)   # dark slate
    fg = (16, 185, 129, 255)  # emerald green
    
    png_images = []
    for sz in sizes:
        try:
            png_data = create_png_bytes(sz, bg, fg)
        except:
            png_data = create_minimal_png(sz, bg)
        png_images.append((sz, png_data))
    
    # ICO format:
    # Header: 6 bytes (reserved, type=1, count)
    count = len(png_images)
    header = struct.pack('<HHH', 0, 1, count)
    
    # Directory entries: 16 bytes each
    # Offset starts after header + all directory entries
    offset = 6 + count * 16
    
    directory = b''
    for sz, png_data in png_images:
        w = sz if sz < 256 else 0
        h = sz if sz < 256 else 0
        entry = struct.pack('<BBBBHHII',
            w,          # width (0 = 256)
            h,          # height (0 = 256)
            0,          # color palette count
            0,          # reserved
            1,          # color planes
            32,         # bits per pixel
            len(png_data),
            offset
        )
        directory += entry
        offset += len(png_data)
    
    # Write ICO
    with open(output_path, 'wb') as f:
        f.write(header)
        f.write(directory)
        for _, png_data in png_images:
            f.write(png_data)
    
    print(f"ICO created: {output_path} ({os.path.getsize(output_path)} bytes)")

if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), 'electron', 'icon.ico')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    create_ico(out)
    print("Done!")
