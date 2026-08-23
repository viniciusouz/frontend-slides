import unittest
from unittest.mock import MagicMock, patch
import os
import sys
import importlib.util

class TestExtractPptx(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # We need to import extract-pptx.py which has a hyphen in the name
        spec = importlib.util.spec_from_file_location("extract_pptx", os.path.join(os.path.dirname(__file__), "extract-pptx.py"))
        cls.extract_pptx_module = importlib.util.module_from_spec(spec)

        # Add a mock pptx module to sys.modules before executing the module to avoid ImportError
        cls.original_pptx = sys.modules.get('pptx')
        sys.modules['pptx'] = MagicMock()

        spec.loader.exec_module(cls.extract_pptx_module)
        cls.extract_pptx = cls.extract_pptx_module.extract_pptx

        # Inject the mocked presentation into the module for patching
        cls.original_extract_pptx = sys.modules.get('extract_pptx')
        sys.modules['extract_pptx'] = cls.extract_pptx_module

    @classmethod
    def tearDownClass(cls):
        # Clean up sys.modules
        if cls.original_pptx is None:
            del sys.modules['pptx']
        else:
            sys.modules['pptx'] = cls.original_pptx

        if cls.original_extract_pptx is None:
            if 'extract_pptx' in sys.modules:
                del sys.modules['extract_pptx']
        else:
            sys.modules['extract_pptx'] = cls.original_extract_pptx

    def setUp(self):
        self.output_dir = "test_output"
        os.makedirs(self.output_dir, exist_ok=True)
        self.assets_dir = os.path.join(self.output_dir, "assets")

    def tearDown(self):
        # Clean up files created during test
        if os.path.exists(self.assets_dir):
            for file in os.listdir(self.assets_dir):
                os.remove(os.path.join(self.assets_dir, file))
            os.rmdir(self.assets_dir)
        if os.path.exists(self.output_dir):
            for file in os.listdir(self.output_dir):
                os.remove(os.path.join(self.output_dir, file))
            os.rmdir(self.output_dir)

    @patch('extract_pptx.Presentation')
    def test_extract_pptx(self, mock_presentation):
        # Set up mock presentation
        mock_prs = MagicMock()
        mock_presentation.return_value = mock_prs

        # Set up mock slide
        mock_slide = MagicMock()
        mock_prs.slides = [mock_slide]

        # Set up mock shapes
        mock_title_shape = MagicMock()
        mock_title_shape.has_text_frame = True
        mock_title_shape.text = "Test Title"
        mock_title_shape.shape_type = 1 # Not a picture

        mock_text_shape = MagicMock()
        mock_text_shape.has_text_frame = True
        mock_text_shape.text = "Test Content"
        mock_text_shape.shape_type = 1 # Not a picture

        mock_image_shape = MagicMock()
        mock_image_shape.has_text_frame = False
        mock_image_shape.shape_type = 13 # Picture
        mock_image_shape.image.blob = b"fakeimagebytes"
        mock_image_shape.image.ext = "png"
        mock_image_shape.width = 100
        mock_image_shape.height = 200

        mock_shapes = MagicMock()
        mock_shapes.__iter__.return_value = iter([mock_title_shape, mock_text_shape, mock_image_shape])
        mock_shapes.title = mock_title_shape
        mock_slide.shapes = mock_shapes

        # Set up mock notes
        mock_slide.has_notes_slide = True
        mock_slide.notes_slide.notes_text_frame.text = "Test Notes"

        # Call the function
        result = self.extract_pptx_module.extract_pptx("dummy.pptx", self.output_dir)

        # Assertions
        self.assertEqual(len(result), 1)
        slide_data = result[0]
        self.assertEqual(slide_data["number"], 1)
        self.assertEqual(slide_data["title"], "Test Title")
        self.assertEqual(len(slide_data["content"]), 1)
        self.assertEqual(slide_data["content"][0]["type"], "text")
        self.assertEqual(slide_data["content"][0]["content"], "Test Content")

        self.assertEqual(len(slide_data["images"]), 1)
        self.assertEqual(slide_data["images"][0]["path"], "assets/slide1_img1.png")
        self.assertEqual(slide_data["images"][0]["width"], 100)
        self.assertEqual(slide_data["images"][0]["height"], 200)

        self.assertEqual(slide_data["notes"], "Test Notes")

        # Verify image was written
        expected_image_path = os.path.join(self.assets_dir, "slide1_img1.png")
        self.assertTrue(os.path.exists(expected_image_path))
        with open(expected_image_path, "rb") as f:
            self.assertEqual(f.read(), b"fakeimagebytes")


if __name__ == '__main__':
    unittest.main()
