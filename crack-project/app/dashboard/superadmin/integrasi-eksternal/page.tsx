"use client";

import { useRef, useState, type KeyboardEvent } from "react";
//const [board, setBoard] = useState(generateRandomPuzzle);

type Board = number[][];

// 1. Membuat board kosong 9 x 9
const generateRandomBoard = (): Board => {
  const board: Board = [];

  for (let row = 0; row < 9; row++) {
    const newRow: number[] = [];

    for (let col = 0; col < 9; col++) {
      newRow.push(0);
    }

    board.push(newRow);
  }

  // 2. Mengisi board menggunakan backtracking
  solveBoard(board);

  return board;
};

// 3. Memeriksa apakah angka boleh ditempatkan
const isValid = (
  board: Board,
  row: number,
  col: number,
  num: number
): boolean => {

  // Memeriksa baris dan kolom
  for (let i = 0; i < 9; i++) {
    if (board[row][i] === num) {
      return false;
    }

    if (board[i][col] === num) {
      return false;
    }
  }

  // Menentukan posisi awal kotak 3 x 3
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;

  // Memeriksa kotak 3 x 3
  for (let r = startRow; r < startRow + 3; r++) {
    for (let c = startCol; c < startCol + 3; c++) {
      if (board[r][c] === num) {
        return false;
      }
    }
  }

  return true;
};

// 4. Mengisi seluruh cell dengan backtracking
const solveBoard = (board: Board): boolean => {

  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {

      // Mencari cell yang masih kosong
      if (board[row][col] === 0) {

        // Membuat urutan angka acak 1-9
        const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];

        for (let i = numbers.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));

          [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
        }

        // Mencoba setiap angka
        for (let i = 0; i < numbers.length; i++) {
          const num = numbers[i];

          if (isValid(board, row, col, num)) {

            // Masukkan angka jika valid
            board[row][col] = num;

            // Lanjutkan mengisi cell berikutnya
            if (solveBoard(board)) {
              return true;
            }

            // Jika gagal, kosongkan kembali cell
            board[row][col] = 0;
          }
        }

        // Semua angka sudah dicoba tetapi tidak berhasil
        return false;
      }
    }
  }

  // Semua cell berhasil diisi
  return true;
};

const getCandidates = (board: Board, row: number, col: number): number[] => {
  const candidates: number[] = [];

  for (let num = 1; num <= 9; num++) {
    if (isValid(board, row, col, num)) {
      candidates.push(num);
    }
  }

  return candidates;
};

const canSolveWithSingles = (board: Board): boolean => {
  const workingBoard = board.map((row) => [...row]);

  while (true) {
    let foundSingle = false;

    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (workingBoard[row][col] !== 0) continue;

        const candidates = getCandidates(workingBoard, row, col);
        if (candidates.length === 1) {
          workingBoard[row][col] = candidates[0];
          foundSingle = true;
        }
      }
    }

    if (!foundSingle) break;
  }

  return workingBoard.every((row) => row.every((cell) => cell !== 0));
};
const generateRandomPuzzle = (): Board => {
  const board = generateRandomBoard();
  const cells: Array<[number, number]> = [];

  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      cells.push([row, col]);
    }
  }

  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }

  for (const [row, col] of cells) {
    const value = board[row][col];
    board[row][col] = 0;

    if (!canSolveWithSingles(board)) {
      board[row][col] = value;
    }
  }

  return board;
};
export default function Sudoku() {
  const [board, setBoard] = useState(generateRandomPuzzle);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const keyboardInputRef = useRef<HTMLInputElement>(null);
  const [keyboardInput, setKeyboardInput] = useState("");

    const handleNumber = (num: number) => {
    if (!selected) return;

    const [row, col] = selected;

    const newBoard = board.map((r) => [...r]);
    newBoard[row][col] = num;

    setBoard(newBoard);
    };

  const clearCell = () => {
    if (!selected) return;

    const [row, col] = selected;

    const newBoard = board.map((r) => [...r]);
    newBoard[row][col] = 0;

    setBoard(newBoard);
  };

  const resetBoard = () => {
    setBoard(generateRandomPuzzle());
    setSelected(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLInputElement) {
      if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        clearCell();
      }
      return;
    }

    if (/^[1-9]$/.test(event.key)) {
      event.preventDefault();
      handleNumber(Number(event.key));
      return;
    }

    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      clearCell();
    }
  };
  return (
    <div
      className="mx-auto max-w-md rounded-2xl bg-white p-5 shadow-lg"
      onKeyDown={handleKeyDown}
    >
      {/* Header */}
      <div className="mb-5 text-center">
        <h1 className="text-2xl font-bold tracking-widest text-slate-800">
          SUDOKU
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Fill the grid with numbers 1–9
        </p>
      </div>

      {/* Sudoku Grid */}
      <div className="grid grid-cols-9 overflow-hidden rounded-md border-2 border-slate-800">
        {board.map((row, rowIndex) =>
          row.map((value, colIndex) => {
            const isSelected =
              selected?.[0] === rowIndex &&
              selected?.[1] === colIndex;

            return (
              <button
                key={`${rowIndex}-${colIndex}`}
                onClick={() => {
                  setSelected([rowIndex, colIndex]);
                  keyboardInputRef.current?.focus();
                }}
                className={`
                flex aspect-square items-center justify-center
                border border-slate-300 text-base sm:text-xl
                transition-colors
                ${colIndex === 2 || colIndex === 5
                    ? "border-r-2 border-r-slate-800"
                    : ""}
                ${rowIndex === 2 || rowIndex === 5
                    ? "border-b-2 border-b-slate-800"
                    : ""}
                ${isSelected
                    ? "bg-blue-200"
                    : "bg-white hover:bg-blue-50"}
                font-medium text-blue-600
                `}
              >
                {value !== 0 ? value : ""}
              </button>
            );
          })
        )}
      </div>

      <input
        ref={keyboardInputRef}
        type="text"
        inputMode="numeric"
        pattern="[1-9]*"
        maxLength={1}
        value={keyboardInput}
        onChange={(event) => {
          const digit = event.currentTarget.value.replace(/[^1-9]/g, "").slice(-1);
          if (digit) handleNumber(Number(digit));
          setKeyboardInput("");
        }}
        className="fixed bottom-0 left-0 h-4 w-4 opacity-0"
        autoComplete="off"
        tabIndex={-1}
        aria-label="Sudoku keyboard input"
      />
      {/* Number Pad */}
      <div className="mt-5 grid grid-cols-9 gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <button
            key={num}
            onClick={() => handleNumber(num)}
            className="aspect-square rounded-md bg-blue-50
                       font-semibold text-blue-600
                       transition hover:bg-blue-600
                       hover:text-white"
          >
            {num}
          </button>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="mt-4 flex gap-2">
        <button
          onClick={clearCell}
          className="flex-1 rounded-lg border border-slate-300
                     py-2 text-sm font-medium text-slate-600
                     transition hover:bg-slate-100"
        >
          Erase
        </button>

        <button
          onClick={resetBoard}
          className="flex-1 rounded-lg bg-slate-800
                     py-2 text-sm font-medium text-white
                     transition hover:bg-slate-700"
        >
          Reset
        </button>
      </div>
    </div>
  );
}