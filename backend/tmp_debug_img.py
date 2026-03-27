import base64
import numpy as np
import cv2

data = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAIBAQEBAQIBAQECAgICAgQDAgICAgUEBAMEBgUGBgYFBgYGBwkHBgYIBwgYCQoJCgoKChoKDAwMDAwMDAwMDAn/2wBDAQICAgICAgUDAwUKBwYHDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAz/wAARCAAKAAoDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZnaGlqc3R1dnd4eXqGhc4uHiInJikpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD9qPiJ8RPDfwu8K3Pi/wAU3Rjt4BsiijAMtxKfuRRrn5mPYZwBkkAAkfCPxZ/bD+KvxD1uW70rX7rw9pistnZaXc+UQmeGkkXDO5HU9OwAxz5p/wAfP8A7Y3/AAMf+yD86+f/AIPa/rf9oXWj/a91/qM/69v70nv9P6161KjBQ9pLU46mKrSlyo/Zn9g/Xdc8Rfsw+HdY8Q6xdX93M975t1e3DyyP/pk/V3JJ49Tyfyr2GvCP+Ca7M37InhcuxJ/07JJ/wCnuevd68at/FlY9WldU1c//9k="
if ";" in data:
    try:
        _, b64data = data.split(",")
        print(f"Prefix found, stripping... Length: {len(b64data)}")
    except ValueError:
        b64data = data
        print("Comma not found, using whole string")
else:
    b64data = data
    print("No semicolon found")

try:
    frame_bytes = base64.b64decode(b64data)
    print(f"Decoded successfully. Bytes: {len(frame_bytes)}")
    nparr = np.frombuffer(frame_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is not None:
        print(f"Image shape: {img.shape}")
    else:
        print("Image decoding failed (img is None)")
except Exception as e:
    print(f"Error during decode: {e}")
