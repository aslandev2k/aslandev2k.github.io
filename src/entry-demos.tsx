import { movedDemo } from './data/demos.ts'
import { DemosPage } from './demos/DemosPage.tsx'
import { mount } from './mount.tsx'
import './styles/demos.css'

const moved = movedDemo(location.hash)
if (moved) location.replace(moved)
else mount(<DemosPage />)
