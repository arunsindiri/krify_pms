import { configureStore } from '@reduxjs/toolkit'

// Temporary root reducer: keeps the initial state an empty object without the
// warning Redux emits for `reducer: {}`. Replace it with `{ name: sliceReducer }`
// (or extend it) when the first genuine shared client-state requirement arrives.
const rootReducer = (state = {}) => state

export const store = configureStore({
  reducer: rootReducer,
  devTools: import.meta.env.DEV,
})
