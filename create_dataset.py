import os
import shutil
import random

source = r"C:\Users\TEENA\.cache\kagglehub\datasets\dansbecker\food-101\versions\1\food-101\food-101\images"

destination = r"C:\Users\TEENA\OneDrive\Desktop\FICACE\model\dataset"
classes = [
    "apple_pie",
    "hamburger",
    "pizza",
    "fried_rice",
    "hot_dog",
    "ice_cream",
    "lasagna",
    "french_fries",
    "samosa",
    "sushi"
]

images_per_class = 300

os.makedirs(destination, exist_ok=True)

for food in classes:

    src_folder = os.path.join(source, food)
    dst_folder = os.path.join(destination, food)

    os.makedirs(dst_folder, exist_ok=True)

    images = os.listdir(src_folder)
    random.shuffle(images)

    selected = images[:images_per_class]

    for img in selected:

        shutil.copy(
            os.path.join(src_folder, img),
            os.path.join(dst_folder, img)
        )

print("Dataset Created Successfully")