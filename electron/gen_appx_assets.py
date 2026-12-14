import os
from PIL import Image, ImageDraw

def draw_anchor(draw, cx, cy, s, fg_color):
    """Draw a clean geometric anchor icon centered at (cx, cy) with scale s."""
    # Top ring
    ring_r = s * 0.16
    draw.ellipse([cx - ring_r, cy - s * 0.42 - ring_r, cx + ring_r, cy - s * 0.42 + ring_r], outline=fg_color, width=max(2, int(s * 0.05)))
    
    # Central shank
    draw.line([cx, cy - s * 0.25, cx, cy + s * 0.35], fill=fg_color, width=max(2, int(s * 0.06)))
    
    # Crossbar
    bar_y = cy - s * 0.12
    draw.line([cx - s * 0.28, bar_y, cx + s * 0.28, bar_y], fill=fg_color, width=max(2, int(s * 0.055)))
    
    # Flukes / bottom crescent
    crescent_bbox = [cx - s * 0.38, cy - s * 0.1, cx + s * 0.38, cy + s * 0.38]
    draw.arc(crescent_bbox, start=0, end=180, fill=fg_color, width=max(2, int(s * 0.065)))
    
    # Arrowhead tips on flukes
    tip_size = s * 0.08
    # Left tip
    draw.polygon([(cx - s * 0.38, cy + s * 0.14 - tip_size), (cx - s * 0.38 - tip_size * 0.6, cy + s * 0.14 + tip_size), (cx - s * 0.38 + tip_size * 0.6, cy + s * 0.14 + tip_size)], fill=fg_color)
    # Right tip
    draw.polygon([(cx + s * 0.38, cy + s * 0.14 - tip_size), (cx + s * 0.38 - tip_size * 0.6, cy + s * 0.14 + tip_size), (cx + s * 0.38 + tip_size * 0.6, cy + s * 0.14 + tip_size)], fill=fg_color)

def generate_square_logo(out_path, width, height, is_wide=False):
    img = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Draw dark rounded background
    pad = max(2, int(min(width, height) * 0.04))
    draw.rounded_rectangle([pad, pad, width - pad, height - pad], radius=max(4, int(min(width, height) * 0.18)), fill=(11, 15, 23, 255), outline=(6, 182, 212, 180), width=max(1, int(min(width, height) * 0.03)))
    
    cx = width // 2
    cy = height // 2
    s = min(width, height) * 0.65
    draw_anchor(draw, cx, cy, s, (6, 182, 212, 255))
    
    img.save(out_path, 'PNG')
    print(f"Generated: {out_path} ({width}x{height})")

def main():
    target_dir = os.path.join(os.path.dirname(__file__), 'appx')
    os.makedirs(target_dir, exist_ok=True)
    
    generate_square_logo(os.path.join(target_dir, 'StoreLogo.png'), 50, 50)
    generate_square_logo(os.path.join(target_dir, 'Square44x44Logo.png'), 44, 44)
    generate_square_logo(os.path.join(target_dir, 'Square150x150Logo.png'), 150, 150)
    generate_square_logo(os.path.join(target_dir, 'Wide310x150Logo.png'), 310, 150, is_wide=True)
    print("All appx assets created successfully.")

if __name__ == '__main__':
    main()
