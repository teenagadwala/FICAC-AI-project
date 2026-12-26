import os

images_path = r"C:\Users\TEENA\.cache\kagglehub\datasets\dansbecker\food-101\versions\1\food-101\food-101\images"

print("Path exists:", os.path.exists(images_path))
print("Number of classes:", len(os.listdir(images_path)))
print("First 10 classes:")
print(os.listdir(images_path)[:10])