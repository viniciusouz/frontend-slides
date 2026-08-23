import pytest
import importlib.util
import os
from pptx.exc import PackageNotFoundError

def load_module_from_path(module_name, file_path):
    spec = importlib.util.spec_from_file_location(module_name, file_path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

script_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '../scripts/extract-pptx.py'))
extract_pptx_module = load_module_from_path('extract_pptx', script_path)

def test_extract_pptx_invalid_file():
    with pytest.raises(PackageNotFoundError):
        extract_pptx_module.extract_pptx("non_existent_file_path.pptx")
