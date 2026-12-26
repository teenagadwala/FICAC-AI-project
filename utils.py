from PIL import Image
import numpy as np

def preprocess_image(image):

    image = image.resize((224, 224))

    image = np.array(image).astype(np.float32)

    image = np.expand_dims(
        image,
        axis=0
    )

    return image