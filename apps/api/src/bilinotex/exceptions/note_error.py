# exceptions.py
from bilinotex.shared.enums.error_codes import NoteErrorEnum


class NoteError(Exception):
    def __init__(self, message: str,code: NoteErrorEnum) -> None:
        super().__init__(message)
        self.code=code
        self.message = message