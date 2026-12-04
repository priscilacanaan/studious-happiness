import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowDownRight, ArrowUpRight, Building2, Check, ChevronDown, ChevronLeft,
  ChevronRight, Copy, House, Menu, MousePointer2, Pause, Play, Plus, RotateCcw,
  Sun, X, Zap,
} from 'lucide-react'
import * as T from 'three'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Sem hospedagem própria: materiais e HDRI vêm da Poly Haven.
// As fotos dos projetos vêm do portfólio público creditado na página.
const WHATSAPP_NUMBER = ''
const photoFiles: Record<string, string> = {
  'jotabasso': 'Jotabasso-Rondonopolis.png',
  'fazenda-janice': '9.png',
  'otavio': 'Otavio-Boff.png',
  'agrotrevo': '7.png',
  'supermercado': 'Supermercado-Nunes.png',
}
const assetCache = new Map<string, string>()

function assetUrl(path: string) {
  if (path === 'materiais/entorno.hdr') {
    return 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/syferfontein_6d_clear_1k.hdr'
  }
  if (path.startsWith('projetos/')) {
    const name = path.split('/')[1].replace('.webp', '')
    return 'https://contrafo.com/wp-content/uploads/2023/11/' + photoFiles[name]
  }
  const texture = path.match(/^materiais\/(.+)_(diff|nor_gl)\.webp$/)
  if (texture) {
    const [, name, map] = texture
    return 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/' +
      name + '/' + name + '_' + map + '_1k.jpg'
  }
  if (path === 'materiais/arvore.webp') return treeTextureUrl()
  const cached = assetCache.get('house')
  if (cached) return cached
  const url = 'data:image/webp;base64,' + previewImages.house.replace(/\s/g, '')
  assetCache.set('house', url)
  return url
}

// Copa das árvores gerada em canvas: a versão em base64 não foi copiada integralmente.
let treeUrl: string | undefined
function treeTextureUrl() {
  if (treeUrl) return treeUrl
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const blobs: [number, number, number, string][] = [
    [128, 118, 76, '#5f7a3a'], [84, 146, 56, '#50692f'], [172, 146, 58, '#6b8741'],
    [128, 168, 68, '#587434'], [108, 84, 44, '#6e8a45'], [150, 88, 42, '#4f6a2e'],
    [128, 198, 46, '#5a7636'],
  ]
  for (const [x, y, r, fill] of blobs) {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  treeUrl = canvas.toDataURL('image/png')
  return treeUrl
}

// Materiais e paisagismo
function siteMaterials(manager: T.LoadingManager) {
  const loader = new T.TextureLoader(manager)
  function texture(asset: string, map: 'diff' | 'nor_gl', repeat: [number, number]) {
    const image = loader.load(assetUrl('materiais/' + asset + '_' + map + '.webp'))
    image.colorSpace = map === 'diff' ? T.SRGBColorSpace : T.NoColorSpace
    image.wrapS = image.wrapT = T.RepeatWrapping
    image.repeat.set(...repeat)
    image.anisotropy = 8
    return image
  }
  function surface(asset: string, color: string, repeat: [number, number], roughness = .86, depth = .65) {
    return new T.MeshStandardMaterial({
      color, roughness,
      map: texture(asset, 'diff', repeat),
      normalMap: texture(asset, 'nor_gl', repeat),
      normalScale: new T.Vector2(depth, depth),
    })
  }

  return {
    concrete: surface('concrete_wall_001', '#bdb7a8', [2, 1], .87),
    plaster: surface('concrete_wall_001', '#e3dac4', [2, 1], .9, .34),
    wood: surface('brown_planks_03', '#d5ad85', [1, .8], .7, .46),
    floor: surface('wood_floor', '#eee3d0', [3, 2], .73, .32),
    pavers: surface('square_concrete_pavers', '#ada497', [2, 2]),
    tree: loader.load(assetUrl('materiais/arvore.webp'), image => { image.colorSpace = T.SRGBColorSpace }),
    grass: surface('grass_path_2', '#929b6e', [12, 12], .96, .55),
  }
}

function randomGenerator(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function landscape(scene: T.Scene, grass: T.Material, pavers: T.Material, tree: T.Texture) {
  const garden = new T.Group()
  const lawn = new T.Mesh(new T.PlaneGeometry(86, 86), grass)
  lawn.rotation.x = -Math.PI / 2
  lawn.position.y = -.065
  lawn.receiveShadow = true
  garden.add(lawn)

  const terrace = new T.Mesh(new T.PlaneGeometry(10.35, 3.05), pavers)
  terrace.rotation.x = -Math.PI / 2
  terrace.position.set(-.63, -.005, 3.23)
  terrace.receiveShadow = true
  garden.add(terrace)

  const step = new T.BoxGeometry(1.16, .07, .52)
  for (let index = 0; index < 12; index++) {
    const path = new T.Mesh(step, pavers)
    path.position.set(-.7 - index * .14, -.019, 4.65 + index * .63)
    path.receiveShadow = true
    path.castShadow = true
    garden.add(path)
  }
  scene.add(garden)

  const treePositions = [
    [4.9, -3.7, 5.1, .94], [-6.7, -3.5, 4.7, .87], [-8.2, -7.6, 6.5, 1.06],
    [7.8, -8.2, 6.4, 1.12], [-3.4, -10.5, 6.3, 1.04], [2.1, -9.8, 5.6, .85],
    [11.1, -9.4, 6.1, 1.15], [-12.2, -6.7, 6.2, 1.04], [.3, -14, 5.8, 1.13],
  ]
  const canopy = new T.PlaneGeometry(1, 1)
  const leaves = new T.MeshBasicMaterial({ map: tree, alphaTest: .52, side: T.DoubleSide, color: '#cbc2a6', toneMapped: false })
  treePositions.forEach(([x, z, height, ratio], index) => {
    const crown = new T.Mesh(canopy, leaves)
    crown.position.set(x, height / 2 - .067, z)
    crown.rotation.y = Math.atan2(6.9 - x, 13.6 - z)
    crown.scale.set(height * ratio * (index % 2 ? -1 : 1), height, 1)
    crown.castShadow = true
    garden.add(crown)
  })

  const bladeGeometry = new T.BufferGeometry()
  bladeGeometry.setAttribute('position', new T.Float32BufferAttribute([
    -.024, 0, 0, .024, 0, 0, .018, .38, .09, -.018, .38, .09, 0, .66, .34,
  ], 3))
  bladeGeometry.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4])
  bladeGeometry.computeVertexNormals()
  const bed = [[3.62, 3.28], [3.93, 3.03], [4.20, 2.69], [-4.31, 3.21], [-4.62, 2.89], [3.76, 1.39], [3.78, .92], [4.02, .25]]
  const plants = new T.InstancedMesh(bladeGeometry, new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide }), bed.length * 32)
  const random = randomGenerator(278)
  const blade = new T.Object3D()
  const color = new T.Color()
  bed.forEach(([x, z], cluster) => {
    for (let index = 0; index < 32; index++) {
      blade.position.set(x + (random() - .5) * .28, -.052, z + (random() - .5) * .28)
      blade.rotation.set((random() - .5) * .6, random() * Math.PI * 2, (random() - .5) * .4)
      blade.scale.setScalar(.48 + random() * .65)
      blade.updateMatrix()
      const item = cluster * 32 + index
      plants.setMatrixAt(item, blade.matrix)
      plants.setColorAt(item, color.setHSL(.17 + random() * .08, .28 + random() * .24, .16 + random() * .19))
    }
  })
  plants.castShadow = true
  plants.receiveShadow = true
  garden.add(plants)
}

// Geometria da casa e do interior
const boxGeometry = new T.BoxGeometry(1, 1, 1)
const upholsteredGeometry = new RoundedBoxGeometry(1, 1, 1, 3, .12)
const sphereGeometry = new T.SphereGeometry(1, 12, 9)
const cylinderGeometry = new T.CylinderGeometry(1, 1, 1, 24)
const material = (color: string, roughness = .82) => new T.MeshStandardMaterial({ color, roughness })

function surface(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function mesh(parent: T.Group | T.Scene, geometry: T.BufferGeometry, mat: T.Material, size: number[], position: number[]) {
  const object = new T.Mesh(geometry, mat)
  object.scale.set(size[0], size[1], size[2])
  object.position.set(position[0], position[1], position[2])
  object.castShadow = true
  object.receiveShadow = true
  parent.add(object)
  return object
}
const box = (group: T.Group, mat: T.Material, w: number, h: number, d: number, x: number, y: number, z: number) =>
  mesh(group, boxGeometry, mat, [w, h, d], [x, y, z])

function makeHouse(scene: T.Scene, surfaces: ReturnType<typeof siteMaterials>) {
  const model = new T.Group()
  const roof = new T.Group()
  const rearRoof = new T.Group()
  const panels = new T.Group()
  const shell = new T.Group()
  const glass = new T.Group()
  const interior = new T.Group()
  const electric = new T.Group()
  model.add(roof, rearRoof, panels, shell, glass, interior, electric)
  scene.add(model)

  const { concrete: limestone, plaster, wood: matWood, floor, pavers } = surfaces
  const dark = material('#292b28', .61)
  const fabric = material('#baad95')
  const cushion = material('#ded6c5')
  const sage = material('#8b8471')
  const terracotta = material('#86573e')
  const black = material('#252727', .45)
  const glassMat = new T.MeshPhysicalMaterial({
    color: '#b7c4b9', transparent: true, opacity: .19, roughness: .095,
    metalness: .44, clearcoat: 1, clearcoatRoughness: .09, envMapIntensity: 1.2, depthWrite: false,
  })
  const panelMap = surface(384, 256, ctx => {
    const base = ctx.createLinearGradient(0, 0, 384, 256)
    base.addColorStop(0, '#263956')
    base.addColorStop(.5, '#172641')
    base.addColorStop(1, '#0f1b2a')
    ctx.fillStyle = '#77899d'
    ctx.fillRect(0, 0, 384, 256)
    ctx.fillStyle = '#1d2a3d'
    ctx.fillRect(4, 4, 376, 248)
    for (let row = 0; row < 5; row++) for (let col = 0; col < 8; col++) {
      const x = 7 + col * 46.4
      const y = 7 + row * 48.6
      ctx.fillStyle = base
      ctx.fillRect(x, y, 45, 47)
      ctx.strokeStyle = 'rgba(164,192,229,.25)'
      ctx.lineWidth = .6
      for (let line = 1; line < 5; line++) {
        ctx.beginPath()
        ctx.moveTo(x, y + line * 9.4)
        ctx.lineTo(x + 45, y + line * 9.4)
        ctx.stroke()
      }
    }
  })
  const panelMat = new T.MeshPhysicalMaterial({ map: panelMap, color: '#edf2fa', roughness: .31, metalness: .22, clearcoat: .55, clearcoatRoughness: .24, envMapIntensity: .38, emissive: '#aacd56', emissiveIntensity: 0 })
  const panelFrame = material('#76827d', .39)

  box(model, limestone, 7.55, .19, 4.9, -.43, .095, -.09)
  box(model, floor, 6.88, .071, 4.16, -.47, .222, -.17)
  box(model, pavers, 4.63, .12, 1.14, -.28, .062, 2.61)
  box(model, limestone, 3.83, .10, .65, -.16, .124, 2.45)
  for (let index = 0; index < 14; index++) {
    box(model, matWood, .15, .042, .8, -3.85 + index * .169, .15, 2.47)
  }

  const wallHeight = 2.30
  const wall = (w: number, d: number, x: number, z: number, mat = plaster) => box(shell, mat, w, wallHeight, d, x, wallHeight / 2, z)
  shell.position.y = .25
  glass.position.y = .25
  box(model, plaster, 7.1, 2.30, .13, -.45, 1.40, -2.16)
  wall(.15, 4.25, -3.99, -.08, limestone)
  wall(.16, 2.03, 3.06, -1.14)
  wall(.15, .38, 3.06, 1.9, limestone)
  wall(1.15, .13, -3.37, 2.02)
  wall(.82, .13, 2.6, 2.02, matWood)
  wall(.12, 2.12, -.72, -1.08, limestone)
  wall(1.62, .12, -2.8, -.16, limestone)
  for (let i = 0; i < 10; i++) box(shell, matWood, .055, 2.30, .085, -3.91 + i * .112, 1.15, 2.106)
  for (let i = 0; i < 11; i++) box(shell, matWood, .07, 2.30, .08, 2.2 + i * .075, 1.15, 2.103)
  function frontWindow(x: number, w: number) {
    const h = 2.13
    box(glass, glassMat, w, h, .028, x, 1.12, 2.026).castShadow = false
    for (const y of [.09, 2.19]) box(glass, black, w, .052, .075, x, y, 2.04)
    for (const delta of [-w / 2, 0, w / 2]) box(glass, black, .047, 2.16, .075, x + delta, 1.15, 2.04)
    box(glass, black, .026, .24, .062, x + .075, 1.12, 2.10)
  }
  frontWindow(-1.63, 2.34)
  frontWindow(.86, 2.62)
  box(glass, glassMat, .028, 2.13, 1.83, 3.06, 1.12, .82).castShadow = false
  for (const y of [.09, 2.19]) box(glass, black, .075, .052, 1.9, 3.07, y, .8)
  for (const z of [-.14, .8, 1.74]) box(glass, black, .075, 2.16, .046, 3.07, 1.15, z)

  roof.position.set(-.43, 2.68, -.09)
  const roofSurface = material('#4d514c', .83)
  const roofEdge = material('#262a28', .55)
  box(roof, roofEdge, 7.96, .195, 5.16, 0, 0, 0)
  box(roof, roofSurface, 7.88, .047, 5.09, 0, .108, 0)
  box(roof, matWood, 7.89, .038, 5.10, 0, -.114, 0)
  for (let i = 0; i < 13; i++) box(roof, roofEdge, .019, .016, 5.01, -3.6 + i * .60, .139, 0)

  box(rearRoof, roofEdge, 7.96, .195, 1.66, -.43, 2.68, -1.75)
  box(rearRoof, roofSurface, 7.88, .047, 1.61, -.43, 2.788, -1.75)
  rearRoof.visible = false

  const downlight = new T.MeshStandardMaterial({ color: '#fff3d4', emissive: '#ffc47a', emissiveIntensity: 2 })
  for (const x of [-3.1, -1.6, .25, 1.86, 2.82]) {
    mesh(roof, cylinderGeometry, dark, [.056, .019, .056], [x, -.14, 2.24])
    mesh(roof, cylinderGeometry, downlight, [.041, .01, .041], [x, -.154, 2.24])
  }
  for (const [x, z, intensity] of [[-2.2, .1, 5], [1.45, .1, 7]]) {
    const light = new T.PointLight('#ffd5a4', intensity, 5, 2)
    light.position.set(x, 2.38, z)
    model.add(light)
  }

  const panelMeshes: T.Mesh[] = []
  const hotspot = new T.Object3D()
  panels.position.set(-.54, 2.95, -1.15)
  box(panels, dark, 5.61, .06, .07, 0, -.047, -.78)
  box(panels, dark, 5.61, .06, .07, 0, -.047, .78)
  for (const x of [-2.24, .1, 2.24]) for (const z of [-.7, .64]) box(panels, dark, .068, .17, .12, x, -.11, z)
  for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
    const x = (col - 1.5) * 1.395
    const z = (row - .5) * 1.045
    box(panels, panelFrame, 1.347, .065, 1.008, x, 0, z)
    const panel = mesh(panels, new T.PlaneGeometry(1.303, .967), panelMat, [1, 1, 1], [x, .034, z])
    panel.rotation.x = -Math.PI / 2
    panelMeshes.push(panel)
  }
  hotspot.position.set(1.07, .16, .37)
  panels.add(hotspot)

  // Móveis sobre o piso do corte arquitetônico.
  const rug = material('#b6a589')
  box(interior, rug, 2.68, .025, 1.88, 1.51, .29, .95)
  box(interior, sage, 2.06, .27, .72, .76, .51, 1.39)
  box(interior, sage, 2.13, .51, .14, .76, .65, 1.72)
  for (const x of [-.24, 1.76]) box(interior, sage, .15, .45, .73, x, .62, 1.39)
  for (const x of [.13, .76, 1.39]) {
    mesh(interior, upholsteredGeometry, fabric, [.54, .13, .5], [x, .70, 1.35])
    mesh(interior, upholsteredGeometry, cushion, [.43, .32, .14], [x, .86, 1.61]).rotation.x = -.16
  }
  mesh(interior, cylinderGeometry, matWood, [.42, .08, .42], [1.2, .61, .65])
  mesh(interior, cylinderGeometry, dark, [.065, .30, .065], [1.2, .44, .65])
  box(interior, terracotta, .15, .039, .18, 1.2, .67, .62).rotation.y = .2
  box(interior, matWood, 1.8, .39, .37, 1.71, .47, -1.86)
  box(interior, dark, 1.29, .61, .057, 1.72, .99, -1.87)
  box(interior, black, .37, .06, .15, 1.72, .70, -1.83)
  box(interior, matWood, 2.55, .63, .58, -2.64, .57, -1.74)
  box(interior, plaster, 2.6, .085, .62, -2.64, .92, -1.74)
  for (const x of [-3.32, -2.64, -1.96]) box(interior, dark, .22, .026, .032, x, .8, -1.433)
  box(interior, dark, .45, .021, .38, -2.2, .97, -1.74)
  for (const x of [-2.31, -2.08]) mesh(interior, cylinderGeometry, black, [.072, .027, .072], [x, .988, -1.74])
  box(interior, matWood, 1.46, .08, .78, -2.45, .77, .83)
  for (const x of [-3.03, -1.87]) for (const z of [.56, 1.11]) box(interior, dark, .06, .49, .06, x, .49, z)
  for (const x of [-2.85, -2.08]) for (const z of [.19, 1.47]) {
    box(interior, sage, .39, .08, .37, x, .54, z)
    box(interior, sage, .39, .31, .061, x, .69, z + (z > 1 ? .15 : -.15))
    for (const dx of [-.14, .14]) for (const dz of [-.13, .13]) box(interior, matWood, .047, .26, .047, x + dx, .40, z + dz)
  }
  box(interior, plaster, .52, .64, .17, -.52, .73, -1.67)
  box(interior, dark, .22, .096, .026, -.52, .87, -1.57)

  const steel = new T.MeshStandardMaterial({ color: '#aeb3a8', roughness: .25, metalness: .9 })
  box(interior, steel, .4, .025, .36, -3.39, .97, -1.75)
  box(interior, black, .32, .016, .28, -3.39, .986, -1.75)
  mesh(interior, cylinderGeometry, steel, [.018, .19, .018], [-3.4, 1.06, -1.97])
  box(interior, steel, .034, .028, .13, -3.4, 1.16, -1.91)
  for (const x of [-3.16, -2.49, -1.82]) {
    box(interior, matWood, .56, .42, .28, x, 1.89, -1.97)
    box(interior, black, .019, .16, .022, x + .20, 1.83, -1.82)
  }
  for (let i = 0; i < 5; i++) {
    box(interior, i % 2 === 0 ? fabric : terracotta, .043, .17 + i * .009, .15, 2.38 + i * .044, .77, -1.78)
  }
  mesh(interior, cylinderGeometry, dark, [.022, 1.27, .022], [2.64, .9, 1.26])
  mesh(interior, cylinderGeometry, dark, [.19, .025, .19], [2.64, .29, 1.26])
  mesh(interior, cylinderGeometry, cushion, [.165, .23, .165], [2.64, 1.55, 1.26])
  mesh(interior, cylinderGeometry, terracotta, [.145, .225, .145], [2.62, .38, -.46])
  const potLeaf = material('#4a6033')
  for (let index = 0; index < 13; index++) {
    const angle = index * 2.4
    const leaf = mesh(interior, sphereGeometry, potLeaf, [.042, .022, .21], [2.62 + Math.sin(angle) * .12, .53 + index * .017, -.46 + Math.cos(angle) * .12])
    leaf.rotation.set(-.5, angle, .13)
  }

  const routes = [
    [[-.53, 2.95, -1.28], [-.53, 2.62, -1.91], [-.53, 1.06, -1.91], [-.53, .92, -1.59]],
    [[-.53, .92, -1.59], [-.53, .38, -1.59], [-.53, .38, -.43], [-2.17, .38, -.43], [-2.17, .38, -1.67], [-2.17, 1.01, -1.67]],
    [[-.53, .92, -1.59], [-.53, .38, -1.59], [.68, .38, -1.59], [1.71, .38, -1.59], [1.71, 1.01, -1.80]],
    [[-.53, .92, -1.59], [-.53, .38, -1.59], [-.53, .38, .68], [1.17, .38, .68], [1.17, .70, .68]],
  ].map(points => {
    const path = new T.CurvePath<T.Vector3>()
    const vertices = points.map(point => new T.Vector3(...point as [number, number, number]))
    for (let index = 1; index < vertices.length; index++) path.add(new T.LineCurve3(vertices[index - 1], vertices[index]))
    return path
  })
  const traceMaterial = new T.MeshBasicMaterial({ color: '#b1d92d', transparent: true, opacity: 0, depthWrite: false })
  const pulseMaterial = new T.MeshBasicMaterial({ color: '#edff90', transparent: true, opacity: 0, depthWrite: false })
  const traces = routes.map(route => {
    const trace = new T.Mesh(new T.TubeGeometry(route, 45, .019, 6, false), traceMaterial)
    trace.renderOrder = 4
    electric.add(trace)
    return trace
  })
  const pulses = routes.map(() => {
    return Array.from({ length: 3 }, () => {
      const pulse = mesh(electric, sphereGeometry, pulseMaterial, [.058, .058, .058], [0, 0, 0])
      pulse.castShadow = false
      pulse.renderOrder = 5
      return pulse
    })
  })
  electric.visible = false
  return { roof, rearRoof, panels, shell, glass, interior, electric, panelMeshes, panelMat, hotspot, routes, traces, pulses, traceMaterial, pulseMaterial }
}

// Shaders dos raios solares
const vertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const beamFragment = /* glsl */ `
uniform float time;
uniform float offset;
uniform float strength;
varying vec2 vUv;

void main() {
  float across = abs(vUv.x - .5) * 2.0;
  float glow = exp(-across * across * 5.0) * (1.0 - smoothstep(.62, 1.0, across));
  float core = exp(-across * across * 65.0);
  float pulse = pow(max(0.0, cos((vUv.y * 1.45 + time * .87 + offset) * 6.28318)), 12.0);
  float ends = (1.0 - smoothstep(.45, 1.0, vUv.y)) * smoothstep(0.0, .055, vUv.y);
  float alpha = (glow * .15 + core * (.17 + .48 * pulse)) * ends * strength;
  gl_FragColor = vec4(mix(vec3(1.0, .55, .17), vec3(1.0, .9, .53), core), alpha);
}
`

const contactFragment = /* glsl */ `
uniform float time;
uniform float offset;
uniform float strength;
varying vec2 vUv;

void main() {
  float radius = length(vUv - .5) * 2.0;
  float pulse = pow(max(0.0, cos((time * .87 + offset) * 6.28318)), 12.0);
  float glow = exp(-radius * radius * 6.0) * (1.0 - smoothstep(.65, 1.0, radius));
  gl_FragColor = vec4(1.0, .72, .31, glow * (.16 + .42 * pulse) * strength);
}
`

function makeSolarRays(panels: T.Group, panelMeshes: T.Mesh[], sunPosition: T.Vector3) {
  const geometry = new T.PlaneGeometry(1, 1)
  const vertical = new T.Vector3(0, 1, 0)
  const direction = sunPosition.clone().normalize()
  const orientation = new T.Quaternion().setFromUnitVectors(vertical, direction)
  const materials: T.ShaderMaterial[] = []

  function material(fragmentShader: string, offset: number) {
    const shader = new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, offset: { value: offset }, strength: { value: 0 } },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    })
    materials.push(shader)
    return shader
  }

  for (const [index, panelIndex] of [0, 2, 4, 5, 7].entries()) {
    const hit = panelMeshes[panelIndex].position.clone()
    hit.y += .018
    const length = 2.5 + (index % 3) * .38
    const beam = new T.Group()
    beam.position.copy(hit)
    beam.quaternion.copy(orientation)
    const glow = material(beamFragment, index * .19)
    for (const angle of [0, Math.PI / 2]) {
      const ribbon = new T.Mesh(geometry, glow)
      ribbon.position.y = length / 2
      ribbon.scale.set(.18, length, 1)
      ribbon.rotation.y = angle
      beam.add(ribbon)
    }
    const contact = new T.Mesh(geometry, material(contactFragment, index * .19))
    contact.position.copy(hit)
    contact.rotation.x = -Math.PI / 2
    contact.scale.setScalar(.52)
    panels.add(beam, contact)
  }

  return {
    update(seconds: number, strength: number) {
      for (const shader of materials) {
        shader.uniforms.time.value = seconds
        shader.uniforms.strength.value = strength
      }
    },
  }
}

// Hero interativo em WebGL
const stateLabels = ['Placas solares', 'Inversor', 'Casa energizada']

function SolarScene({ open, onToggle, onIntro, charge }: {
  open: boolean
  onToggle: () => void
  onIntro: () => void
  charge: number
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const resetView = useRef(() => {})
  const stage = useRef<HTMLDivElement>(null)
  const sceneOpen = useRef(open)
  const sceneCharge = useRef(charge)
  const toggle = useRef(onToggle)
  const intro = useRef(onIntro)
  const skipIntro = useRef(false)
  const highlighting = useRef(false)
  const [hover, setHover] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [ready, setReady] = useState(false)
  const [assetError, setAssetError] = useState(false)
  sceneOpen.current = open
  sceneCharge.current = charge
  toggle.current = onToggle
  intro.current = onIntro
  highlighting.current = hover

  function handleToggle() {
    skipIntro.current = true
    toggle.current()
  }

  useEffect(() => {
    if (!ready || fallback || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setTimeout(() => {
      if (!skipIntro.current) intro.current()
    }, 500)
    return () => window.clearTimeout(timer)
  }, [ready, fallback])

  useEffect(() => {
    const element = viewport.current
    if (!element) return
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    } catch {
      setFallback(true)
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65))
    renderer.setClearColor(0x747365, 1)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.04
    element.appendChild(renderer.domElement)
    renderer.domElement.setAttribute('aria-hidden', 'true')

    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(32, 1, .1, 110)
    const sky = new T.HemisphereLight(0xe5ebff, 0x79684b, .88)
    const sun = new T.DirectionalLight(0xffe2c4, 2.75)
    sun.position.set(-9, 7.5, 6.1)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.left = -13
    sun.shadow.camera.right = 13
    sun.shadow.camera.top = 11
    sun.shadow.camera.bottom = -11
    sun.shadow.camera.far = 38
    sun.shadow.normalBias = .029
    sun.shadow.bias = -.00013
    const fill = new T.DirectionalLight(0xcad8ee, .42)
    fill.position.set(5, 4, -5)
    scene.add(sky, sun, fill)

    const manager = new T.LoadingManager()
    const surfaces = siteMaterials(manager)
    const house = makeHouse(scene, surfaces)
    const solarRays = makeSolarRays(house.panels, house.panelMeshes, sun.position)
    landscape(scene, surfaces.grass, surfaces.pavers, surfaces.tree)
    let mounted = true
    let assetsReady = false
    let firstFrame = true
    let panorama: T.DataTexture | undefined
    manager.onError = () => { if (mounted) setAssetError(true) }
    manager.onLoad = () => {
      if (!mounted) return
      assetsReady = true
      renderNeeded = true
      renderer.shadowMap.needsUpdate = true
    }
    new RGBELoader(manager).load(assetUrl('materiais/entorno.hdr'), texture => {
      if (!mounted) {
        texture.dispose()
        return
      }
      panorama = texture
      texture.mapping = T.EquirectangularReflectionMapping
      scene.environment = texture
      scene.environmentIntensity = .55
      scene.background = texture
      scene.backgroundIntensity = .82
      scene.backgroundBlurriness = .012
      scene.backgroundRotation.y = -1.1
      scene.environmentRotation.y = -1.1
    })

    let width = 1
    let height = 1
    let visible = true
    let progress = 0
    let hoverProgress = 0
    let orbitX = 0
    let orbitY = 0
    let lastTime = 0
    let sunlightTime = 0
    let frame = 0
    let wasVisible = true
    let renderNeeded = true
    let rotation = 0
    let elevation = 0
    const cameraTarget = new T.Vector3()
    const cameraOffset = new T.Vector3()
    const spherical = new T.Spherical()
    resetView.current = () => {
      rotation = 0
      elevation = 0
      renderNeeded = true
    }
    const pointer = new T.Vector2()
    const ray = new T.Raycaster()
    const projected = new T.Vector3()
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const resize = new ResizeObserver(() => {
      width = element.clientWidth || 1
      height = element.clientHeight || 1
      const aspect = width / height
      const compact = window.matchMedia('(max-width: 690px)').matches
      const fitWidth = compact ? 10.7 : 13.5
      const fitFov = T.MathUtils.radToDeg(2 * Math.atan(fitWidth / (32 * aspect)))
      camera.fov = Math.max(31.5, fitFov)
      camera.setViewOffset(width, height, compact ? 0 : -width * .18, compact ? -height * .167 : 0, width, height)
      renderer.setSize(width, height)
      renderNeeded = true
    })
    resize.observe(element)
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    intersection.observe(element)

    const panelHit = (event: PointerEvent) => {
      const bounds = element.getBoundingClientRect()
      pointer.set((event.clientX - bounds.left) / width * 2 - 1, -(event.clientY - bounds.top) / height * 2 + 1)
      ray.setFromCamera(pointer, camera)
      return ray.intersectObjects(house.panelMeshes).length > 0
    }
    let pointerOnPanel = false
    let drag: { id: number; x: number; y: number; startX: number; startY: number; moved: boolean } | undefined
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || drag) return
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false }
      element.setPointerCapture(event.pointerId)
    }
    const move = (event: PointerEvent) => {
      if (drag?.id === event.pointerId) {
        const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY)
        if (distance > 6) drag.moved = true
        if (drag.moved) {
          rotation -= (event.clientX - drag.x) * .008
          if (event.pointerType !== 'touch') elevation = T.MathUtils.clamp(elevation + (event.clientY - drag.y) * .004, -.4, .4)
          skipIntro.current = true
          renderNeeded = true
          element.style.cursor = 'grabbing'
          setHover(false)
        }
        drag.x = event.clientX
        drag.y = event.clientY
        return
      }
      const hit = panelHit(event)
      if (hit !== pointerOnPanel) {
        pointerOnPanel = hit
        setHover(hit)
        element.style.cursor = hit ? 'pointer' : 'grab'
      }
    }
    const leave = () => {
      if (drag) return
      pointer.set(0, 0)
      pointerOnPanel = false
      setHover(false)
      element.style.cursor = 'grab'
    }
    const release = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return
      const shouldToggle = event.type === 'pointerup' && !drag.moved && panelHit(event)
      drag = undefined
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId)
      element.style.cursor = 'grab'
      if (shouldToggle) {
        skipIntro.current = true
        toggle.current()
      }
    }
    const keydown = (event: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) return
      event.preventDefault()
      skipIntro.current = true
      if (event.key === 'Home') resetView.current()
      if (event.key === 'ArrowLeft') rotation -= .15
      if (event.key === 'ArrowRight') rotation += .15
      if (event.key === 'ArrowUp') elevation = Math.max(-.4, elevation - .1)
      if (event.key === 'ArrowDown') elevation = Math.min(.4, elevation + .1)
      renderNeeded = true
    }
    const lost = () => {
      cancelAnimationFrame(frame)
      setFallback(true)
    }
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerleave', leave)
    element.addEventListener('pointerdown', down)
    element.addEventListener('pointerup', release)
    element.addEventListener('pointercancel', release)
    element.addEventListener('lostpointercapture', release)
    element.addEventListener('keydown', keydown)
    renderer.domElement.addEventListener('webglcontextlost', lost)

    function render(now: number) {
      frame = requestAnimationFrame(render)
      const delta = Math.min(45, now - (lastTime || now))
      lastTime = now
      if (!visible) {
        wasVisible = false
        return
      }
      if (!assetsReady) return
      const destination = sceneOpen.current ? 1 : 0
      const highlight = highlighting.current ? 1 : 0
      const instant = motion.matches
      const desiredX = instant ? 0 : pointer.x * .27
      const desiredY = instant ? 0 : pointer.y * .13
      if (!renderNeeded && wasVisible && progress === destination && hoverProgress === highlight
        && Math.abs(orbitX - desiredX) < .001 && Math.abs(orbitY - desiredY) < .001 && instant) return
      wasVisible = true
      renderNeeded = false
      const lastProgress = progress
      progress = instant ? destination : T.MathUtils.clamp(progress + Math.sign(destination - progress) * delta / 1000, 0, 1)
      hoverProgress = instant ? highlight : T.MathUtils.clamp(hoverProgress + Math.sign(highlight - hoverProgress) * delta / 205, 0, 1)
      orbitX = T.MathUtils.damp(orbitX, desiredX, 5, delta / 1000)
      orbitY = T.MathUtils.damp(orbitY, desiredY, 5, delta / 1000)
      const reveal = T.MathUtils.smoothstep(progress, 0, 1)
      const roofExit = T.MathUtils.smoothstep(progress, 0, .71)
      const flow = T.MathUtils.smoothstep(progress, .45, .99)
      camera.position.set(6.9 + orbitX + reveal * .65, 5.1 + 5.15 * reveal + orbitY, 13.6 - .72 * reveal)
      cameraTarget.set(-.37, 1.37 - .32 * reveal, -.18)
      cameraOffset.copy(camera.position).sub(cameraTarget)
      spherical.setFromVector3(cameraOffset)
      spherical.theta += rotation
      spherical.phi = T.MathUtils.clamp(spherical.phi + elevation, .28, 1.42)
      camera.position.copy(cameraTarget).add(cameraOffset.setFromSpherical(spherical))
      camera.lookAt(cameraTarget)
      house.roof.position.y = 2.68 + .42 * roofExit
      house.roof.visible = roofExit < .55
      house.rearRoof.visible = !house.roof.visible
      house.shell.scale.y = 1 - .79 * reveal
      house.glass.scale.y = 1 - .94 * reveal
      house.panelMat.emissiveIntensity = .075 * hoverProgress + .022 * flow
      if (progress !== lastProgress) renderer.shadowMap.needsUpdate = true
      house.electric.visible = flow > .01
      house.traceMaterial.opacity = flow * .64
      house.pulseMaterial.opacity = flow
      if (house.electric.visible) house.routes.forEach((route, routeIndex) => {
        const energized = sceneCharge.current >= (routeIndex === 0 ? 1 : 45 + (routeIndex - 1) * 12)
        house.traces[routeIndex].visible = energized
        house.pulses[routeIndex].forEach((pulse, index) => {
          pulse.visible = energized
          const phase = (instant ? .13 : now * .00048) + index / 3 - routeIndex * .12
          pulse.position.copy(route.getPointAt(((phase % 1) + 1) % 1))
        })
      })
      if (!instant) sunlightTime += delta / 1000
      solarRays.update(instant ? .24 : sunlightTime, .7 + .22 * reveal + .1 * hoverProgress)
      renderer.render(scene, camera)
      if (firstFrame) {
        firstFrame = false
        setReady(true)
      }
      if (progress === 0 && stage.current) {
        house.hotspot.getWorldPosition(projected).project(camera)
        stage.current.style.setProperty('--panel-x', (projected.x * 50 + 50) + '%')
        stage.current.style.setProperty('--panel-y', (50 - projected.y * 50) + '%')
      }
    }
    frame = requestAnimationFrame(render)

    return () => {
      mounted = false
      cancelAnimationFrame(frame)
      panorama?.dispose()
      intersection.disconnect()
      resize.disconnect()
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerleave', leave)
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('pointerup', release)
      element.removeEventListener('pointercancel', release)
      element.removeEventListener('lostpointercapture', release)
      element.removeEventListener('keydown', keydown)
      resetView.current = () => {}
      renderer.domElement.removeEventListener('webglcontextlost', lost)
      renderer.domElement.remove()
      const materials = new Set<T.Material>()
      scene.traverse(object => {
        if (!(object instanceof T.Mesh)) return
        object.geometry.dispose()
        for (const mat of [object.material].flat()) materials.add(mat)
      })
      for (const mat of materials) {
        if ('map' in mat && mat.map instanceof T.Texture) mat.map.dispose()
        if ('normalMap' in mat && mat.normalMap instanceof T.Texture) mat.normalMap.dispose()
        mat.dispose()
      }
      renderer.dispose()
    }
  }, [])

  return <div ref={stage} className={'scene' + (ready || fallback ? '' : ' scene-loading') + (open ? ' scene-open' : '') + (hover ? ' scene-hover' : '')} aria-label="Demonstração da casa solar">
    <div ref={viewport} tabIndex={ready && !fallback ? 0 : -1} role="region" aria-label="Casa 3D. Arraste para girar ou use as setas do teclado. Home restaura a vista." className={ready ? "viewport viewport-ready" : "viewport viewport-loading"} hidden={fallback} aria-busy={!ready && !fallback} />
    {assetError && <div className="asset-error" role="alert">
      Não foi possível carregar todos os assets originais. Confira a conexão e permita o acesso às fontes públicas de mídia.
    </div>}
    {!ready && !fallback && <div className="scene-loader" role="status">
      <span className="scene-loader-icon" aria-hidden="true"><Sun size={24} /></span>
      <span>Carregando cena 3D</span>
      <span className="scene-loader-track" aria-hidden="true"><i /></span>
    </div>}
    {fallback && <picture className="scene-poster">
      <source media="(max-width: 690px)" srcSet={assetUrl(open ? 'hero-corte-mobile.webp' : 'hero-casa-mobile.webp')} />
      {!open && <source media="(max-width: 1050px)" srcSet={assetUrl('hero-casa-tablet.webp')} />}
      <img src={assetUrl(open ? 'hero-corte.webp' : 'hero-casa.webp')} alt={open ? 'Corte arquitetônico da casa solar' : 'Casa contemporânea com placas solares'} />
    </picture>}
    {!open && <button className="hotspot" onClick={handleToggle} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onFocus={() => { skipIntro.current = true; setHover(true) }} onBlur={() => setHover(false)} aria-label="Ativar placas solares e abrir a casa"><Plus size={21} /></button>}
    {open && <div className="flow-panel" aria-label={'Economia de energia: ' + charge + '%'}>
      <div className="flow-title"><span><Zap size={14} /> Economia de energia</span><strong>{(charge + '%').padEnd(4)}</strong></div>
      <div className="flow-track"><i style={{ transform: 'scaleX(' + charge / 100 + ')' }} /></div>
      <div className="flow-labels">{stateLabels.map((label, i) => <span key={label} className={charge >= [1, 45, 100][i] ? 'active' : ''}>{label}</span>)}</div>
      <span className="sr-only" role="status">{charge === 100 ? 'Simulação concluída. Casa energizada.' : ''}</span>
    </div>}
    {ready && !fallback && <div className="scene-orbit-tools">
      <span>Arraste para girar</span>
      <button type="button" onClick={() => resetView.current()} aria-label="Restaurar ângulo da casa"><RotateCcw size={16} /></button>
    </div>}
    <div className="scene-footer">
      <button type="button" onClick={handleToggle} onFocus={() => { skipIntro.current = true }} disabled={!ready && !fallback} className="scene-action">{open ? <RotateCcw size={15} /> : <MousePointer2 size={15} />} {open ? 'Voltar ao telhado' : 'Clique nas placas para explorar'}</button>
      <span className="scene-status"><Sun size={14} /> {open ? (charge === 100 ? 'Casa energizada' : 'Energia em movimento') : ready || fallback ? 'Visão externa' : ''}</span>
    </div>
  </div>
}

// Página, carrossel e formulário
const propertyTypes = ['Residencial', 'Comercial', 'Rural'] as const
type PropertyType = typeof propertyTypes[number]
type Quote = { cep: string; property: PropertyType; bill: string }

const solutions = {
  Residencial: { title: 'Energia para a sua casa.', description: 'Da geladeira ao ar-condicionado, produza parte da energia que sua rotina consome. O projeto leva em conta seu telhado, a incidência de sol e sua conta de luz.' },
  Comercial: { title: 'Energia para o seu negócio.', description: 'Aproveite o horário de sol para gerar energia enquanto sua empresa está em funcionamento. O projeto considera o perfil de consumo e a área disponível para instalação.' },
  Rural: { title: 'Energia para a sua propriedade.', description: 'Planeje um sistema para a casa, o galpão ou a operação rural. Avaliamos o consumo e o espaço disponível no telhado ou no solo.' },
} satisfies Record<PropertyType, { title: string; description: string }>

const bills = ['Até R$ 300', 'R$ 301 a R$ 600', 'R$ 601 a R$ 1.000', 'Acima de R$ 1.000']
const solutionIcons = { Residencial: House, Comercial: Building2, Rural: Sun }
const whatsapp = WHATSAPP_NUMBER.replace(/\D/g, '')

const projects = [
  { name: 'Usina solar', category: 'Geração em grande escala', photo: 'jotabasso', alt: 'Vista aérea de fileiras de módulos solares instalados no solo' },
  { name: 'Energia no campo', category: 'Aplicação rural', photo: 'fazenda-janice', alt: 'Sistema fotovoltaico instalado no solo em uma propriedade rural' },
  { name: 'Parque fotovoltaico', category: 'Instalação em solo', photo: 'otavio', alt: 'Vista aérea de um conjunto de painéis solares' },
  { name: 'Cobertura solar', category: 'Aplicação em galpões', photo: 'agrotrevo', alt: 'Módulos fotovoltaicos instalados sobre uma cobertura' },
  { name: 'Energia para negócios', category: 'Aplicação comercial', photo: 'supermercado', alt: 'Sistema de energia solar em um estabelecimento comercial' },
]

const projectCount = projects.length
const carouselProjects = [...projects, ...projects, ...projects]

function projectStep(viewport: HTMLDivElement) {
  return viewport.children[1].getBoundingClientRect().left - viewport.children[0].getBoundingClientRect().left
}

function ProjectCarousel() {
  const gallery = useRef<HTMLDivElement>(null)
  const photoDialog = useRef<HTMLDialogElement>(null)
  const [selectedPhoto, setSelectedPhoto] = useState<{ url: string; alt: string } | null>(null)

  useEffect(() => {
    if (selectedPhoto) photoDialog.current?.showModal()
  }, [selectedPhoto])
  const position = useRef(projectCount)
  const [active, setActive] = useState(0)
  const [visible, setVisible] = useState(1)
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [touching, setTouching] = useState(false)
  const [focused, setFocused] = useState(false)

  useLayoutEffect(() => {
    const viewport = gallery.current
    if (!viewport) return

    function align() {
      if (!viewport) return
      setVisible(Number(getComputedStyle(viewport).getPropertyValue('--visible-projects')))
      viewport.scrollTo({ left: position.current * projectStep(viewport), behavior: 'instant' })
    }

    function settle() {
      if (!viewport) return
      const step = projectStep(viewport)
      if (!step) return
      const index = Math.round(viewport.scrollLeft / step)
      const next = index % projectCount
      position.current = projectCount + next
      // The copies have the same visible cards, so recentering after scroll is invisible.
      if (index !== position.current) {
        viewport.scrollTo({ left: position.current * step, behavior: 'instant' })
      }
      setActive(next)
    }

    let timer: number | undefined
    const supportsScrollEnd = 'onscrollend' in viewport
    function onScroll() {
      window.clearTimeout(timer)
      timer = window.setTimeout(settle, 180)
    }

    align()
    const observer = new ResizeObserver(align)
    observer.observe(viewport)
    viewport.addEventListener(supportsScrollEnd ? 'scrollend' : 'scroll', supportsScrollEnd ? settle : onScroll)
    return () => {
      observer.disconnect()
      viewport.removeEventListener(supportsScrollEnd ? 'scrollend' : 'scroll', supportsScrollEnd ? settle : onScroll)
      window.clearTimeout(timer)
    }
  }, [])

  function advance(direction: number) {
    const viewport = gallery.current
    if (!viewport) return
    const step = projectStep(viewport)
    if (!step) return
    const current = Math.round(viewport.scrollLeft / step)
    viewport.scrollTo({ left: (current + direction) * step, behavior: 'auto' })
  }

  useEffect(() => {
    if (paused || hovered || touching || focused || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setTimeout(() => advance(1), 4500)
    return () => window.clearTimeout(timer)
  }, [active, paused, hovered, touching, focused])

  return <div className="project-carousel" role="region" aria-label="Fotos de instalações solares"
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true) }}
    onPointerLeave={event => { if (event.pointerType === 'mouse') setHovered(false) }}>
    <div className="project-controls">
      <button type="button" className="icon-button carousel-autoplay" aria-label={paused ? 'Retomar avanço automático' : 'Pausar avanço automático'} aria-controls="project-gallery" onClick={() => setPaused(value => !value)}>
        {paused ? <Play size={18} /> : <Pause size={18} />}
      </button>
      <button type="button" className="icon-button" aria-label="Projeto anterior" aria-controls="project-gallery" onClick={() => advance(-1)}><ChevronLeft size={20} /></button>
      <span>{active + 1} / {projectCount}</span>
      <button type="button" className="icon-button" aria-label="Próximo projeto" aria-controls="project-gallery" onClick={() => advance(1)}><ChevronRight size={20} /></button>
    </div>
    <div ref={gallery} id="project-gallery" className="project-gallery"
      onTouchStart={() => setTouching(true)}
      onTouchEnd={() => setTouching(false)}
      onTouchCancel={() => setTouching(false)}
      onFocus={() => setFocused(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
      {carouselProjects.map((project, index) => {
        const photoUrl = assetUrl('projetos/' + project.photo + '.webp')
        const first = projectCount + active
        const isVisible = index >= first && index < first + visible
        return <a className="project-card" href={photoUrl} target="_blank" rel="noreferrer" key={index} tabIndex={isVisible ? 0 : -1} aria-hidden={!isVisible} aria-label={'Ampliar foto de ' + project.name} onClick={event => {
            event.preventDefault()
            setSelectedPhoto({ url: photoUrl, alt: project.alt })
          }}>
          <figure><img src={photoUrl} alt={project.alt} width="900" height="1350" loading="eager" decoding="async" /></figure>
          <div className="project-caption"><div><h3>{project.name}</h3><p>{project.category}</p></div><ArrowUpRight size={22} aria-hidden="true" /></div>
        </a>
      })}
    </div>
    <dialog ref={photoDialog} className="project-photo-dialog" aria-label="Foto do projeto"
      onClose={() => setSelectedPhoto(null)}>
      <form method="dialog"><button className="icon-button" aria-label="Fechar foto"><X size={18} /></button></form>
      {selectedPhoto && <img src={selectedPhoto.url} alt={selectedPhoto.alt} />}
    </dialog>
  </div>
}

function Brand() {
  return <a className="brand" href="#inicio" aria-label="SolarZ, início">
    <Sun size={25} strokeWidth={2.3} aria-hidden="true" />
    <span>SolarZ<span className="brand-dot">.</span></span>
  </a>
}

function QuoteDialog({ quote, onClose }: { quote: Quote; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [copied, setCopied] = useState(false)
  const summary = ['Olá, SolarZ! Quero um orçamento para instalação de energia solar.', 'CEP: ' + quote.cep, 'Tipo de imóvel: ' + quote.property, 'Conta mensal: ' + quote.bill].join('\n')

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return <dialog ref={dialog} className="quote-dialog" aria-labelledby="quote-title" onCancel={onClose} onClick={event => {
    if (event.target === event.currentTarget) onClose()
  }}>
    <div className="dialog-content">
      <button className="icon-button close-dialog" onClick={onClose} aria-label="Fechar"><X size={20} /></button>
      <span className="eyebrow"><Sun size={14} /> Seu projeto solar</span>
      <h2 id="quote-title">Resumo para orçamento.</h2>
      <p>{whatsapp ? 'Envie estes dados para iniciar o atendimento.' : 'Copie os dados para compartilhar com o instalador.'}</p>
      <dl>{[['CEP', quote.cep], ['Tipo de imóvel', quote.property], ['Conta mensal', quote.bill]].map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      )}</dl>
      {whatsapp
        ? <a className="button button-primary" href={'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(summary)} target="_blank" rel="noreferrer">Abrir WhatsApp <ArrowUpRight size={18} /></a>
        : <button className="button button-primary" onClick={async () => {
          try {
            await navigator.clipboard.writeText(summary)
            setCopied(true)
          } catch {
            const range = document.createRange()
            const details = dialog.current?.querySelector('dl')
            if (details) {
              range.selectNodeContents(details)
              const selection = window.getSelection()
              selection?.removeAllRanges()
              selection?.addRange(range)
            }
          }
        }}>{copied ? 'Resumo copiado' : 'Copiar resumo'} {copied ? <Check size={17} /> : <Copy size={17} />}</button>}
    </div>
  </dialog>
}

export default function App() {
  useEffect(() => {
    document.title = 'SolarZ Energia Solar'
    document.documentElement.lang = 'pt-BR'
  }, [])
  const [open, setOpen] = useState(false)
  const [charging, setCharging] = useState(0)
  const [menu, setMenu] = useState(false)
  const [property, setProperty] = useState<PropertyType>('Residencial')
  const [cep, setCep] = useState('')
  const [bill, setBill] = useState('')
  const [quote, setQuote] = useState<Quote | null>(null)
  const cepInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCharging(100)
      return
    }
    let animation = 0
    const start = performance.now() + 430
    const tick = (now: number) => {
      const percent = Math.min(100, Math.max(0, Math.round((now - start) / 21)))
      setCharging(percent)
      if (percent < 100) animation = requestAnimationFrame(tick)
    }
    animation = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animation)
  }, [open])

  function toggleScene() {
    setCharging(0)
    setOpen(value => !value)
  }

  function startQuote() {
    window.setTimeout(() => cepInput.current?.focus({ preventScroll: true }), 80)
  }

  function requestQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setQuote({ cep, property, bill })
  }

  return <>
    <style>{pageStyles}</style>
    <header className="site-header" id="inicio">
      <div className="shell header-inner flex items-center justify-between">
        <Brand />
        <nav className={menu ? 'nav-links nav-open' : 'nav-links'} aria-label="Navegação principal">
          <a href="#sobre" onClick={() => setMenu(false)}>A SolarZ</a>
          <a href="#solucoes" onClick={() => setMenu(false)}>Soluções</a>
          <a href="#diferenciais" onClick={() => setMenu(false)}>Diferenciais</a><a href="#trabalhos" onClick={() => setMenu(false)}>Trabalhos</a>
        </nav>
        <div className="flex items-center gap-2">
          <a className="button header-cta" href="#orcamento" onClick={() => { setMenu(false); startQuote() }}>Pedir orçamento <ArrowUpRight size={16} /></a>
          <button className="icon-button mobile-menu" type="button" aria-label={menu ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
      </div>
    </header>

    <main>
      <section id="experiencia" className="hero" aria-labelledby="hero-title">
        <div className="hero-layout">
          <div className="shell hero-content"><div className="hero-copy">
            <p className="eyebrow hero-eyebrow"><span className="sun-dot"><Sun size={12} strokeWidth={2.5} /></span> SolarZ · Energia solar</p>
            <h1 id="hero-title" className="hero-title-solar">Soluções<br />completas em<br /><em>energia solar.</em></h1>
            <p className="hero-description">Planeje a instalação de energia solar para sua casa, empresa ou propriedade rural com a SolarZ.</p>
            <a className="button button-primary hero-cta" href="#orcamento" onClick={startQuote}>Quero energia solar <ArrowDownRight size={18} /></a></div>
          </div>
          <SolarScene open={open} onToggle={toggleScene} onIntro={() => setOpen(true)} charge={charging} />
        </div>

      </section>

      <section id="sobre" className="company-section shell">
        <div className="section-heading"><div><p className="eyebrow">A empresa</p><h2>Conheça a SolarZ.</h2></div><p>Projetamos e instalamos sistemas de energia solar para residências, empresas e propriedades rurais.</p></div>
      </section>
      <section id="diferenciais" className="company-band">
        <div className="shell">
          <div className="section-heading"><div><p className="eyebrow">Por que SolarZ</p><h2>Experiência que<br />faz a diferença.</h2></div></div>
          <div className="company-features">
            <article><Zap size={24} /><h3>Análise do consumo</h3><p>Avaliamos sua conta de luz e as condições do imóvel para dimensionar o sistema.</p></article>
            <article><Check size={24} /><h3>Projeto sob medida</h3><p>Consideramos o espaço disponível e a incidência de sol para definir onde instalar os painéis.</p></article>
            <article><Building2 size={24} /><h3>Da instalação à ativação</h3><p>Acompanhamos a montagem, a conexão dos equipamentos e o início da geração.</p></article>
          </div>
          <div id="missao" className="company-mission"><span className="eyebrow">Nossa missão</span><div><h3>Qualidade para construir.<br />Energia para transformar.</h3><p>Ajudar pessoas e empresas a gerar a própria energia com projetos solares adequados à sua rotina.</p><p className="company-values">Compromisso · Ética e transparência · Inovação · Sustentabilidade</p></div></div>
        </div>
      </section>
      <section id="solucoes" className="solutions shell">
        <div className="section-heading">
          <div><p className="eyebrow"><Sun size={15} /> Soluções</p><h2>Um projeto para<br />cada telhado.</h2></div>
          <p>A instalação começa pelo seu imóvel e pela energia que você usa no dia a dia.</p>
        </div>
        <div className="solution-layout">
          <figure className="solution-photo"><img src={assetUrl('casa-solar.webp')} alt="Casa contemporânea com placas fotovoltaicas no telhado" width="1440" height="960" loading="lazy" /><figcaption>Imagem ilustrativa</figcaption></figure>
          <div className="solution-panel">
            <div className="solution-options" role="group" aria-label="Tipo de solução">
              {propertyTypes.map(type => {
                const Icon = solutionIcons[type]
                return <button key={type} aria-pressed={property === type} onClick={() => setProperty(type)}><Icon size={16} />{type}</button>
              })}
            </div>
            <div className="solution-detail" aria-live="polite">
              <h3>{solutions[property].title}</h3>
              <p>{solutions[property].description}</p>
            </div>
            <a className="text-link" href="#orcamento" onClick={startQuote}>Preparar meu orçamento <ArrowUpRight size={16} /></a>
          </div>
        </div>
      </section>

      <section id="instalacao" className="install">
        <div className="shell">
          <div className="section-heading"><div><p className="eyebrow"><Zap size={15} /> Instalação</p><h2>Do telhado à tomada.</h2></div><p>Veja o que acontece entre o primeiro contato e a geração de energia.</p></div>
          <ol className="steps">
            {[
              ['01', 'Análise', 'Entendemos sua conta de luz, seu consumo e as condições do imóvel.'],
              ['02', 'Projeto', 'Dimensionamos os equipamentos e planejamos a instalação.'],
              ['03', 'Instalação', 'Montamos as placas e conectamos o inversor e os demais equipamentos.'],
              ['04', 'Ativação', 'Após as etapas de conexão, o sistema começa a gerar energia para o imóvel.'],
            ].map(([number, title, body]) => <li key={number}><span>{number}</span><h3>{title}</h3><p>{body}</p></li>)}
          </ol>
        </div>
      </section>
      <section id="trabalhos" className="company-section shell">
        <div className="section-heading"><div><p className="eyebrow">Aplicações solares</p><h2>Projetos de referência.</h2></div><a className="text-link" href="https://contrafo.com/?page_id=9" target="_blank" rel="noreferrer">Ver portfólio da Contrafo <ArrowUpRight size={16} /></a></div>
        <p className="projects-note">Fotos de instalações do portfólio da Contrafo, usadas como referência.</p>
        <ProjectCarousel />
      </section>
      <section id="orcamento" className="final-quote">
        <div className="shell">
          <div className="section-heading"><div><p className="eyebrow">Fale com a SolarZ</p><h2>Seu próximo projeto<br />começa aqui.</h2></div><p>{whatsapp ? 'Informe os dados do imóvel e prepare sua solicitação de energia solar para enviar pelo WhatsApp.' : 'Informe os dados do imóvel para preparar e copiar sua solicitação de orçamento.'}</p></div>
        <form className="quote-bar final-quote-form" onSubmit={requestQuote}>
          <div className="quote-intro"><span className="quote-icon"><Zap size={19} /></span><div><strong>Seu projeto começa aqui.</strong><span>Conte um pouco sobre seu imóvel.</span></div></div>
          <label className="quote-field" htmlFor="cep">Seu CEP<input ref={cepInput} id="cep" name="cep" value={cep} onChange={event => {
            const digits = event.target.value.replace(/\D/g, '').slice(0, 8)
            setCep(digits.length > 5 ? digits.slice(0, 5) + '-' + digits.slice(5) : digits)
          }} autoComplete="postal-code" inputMode="numeric" placeholder="00000-000" pattern="[0-9]{5}-[0-9]{3}" title="Informe os oito dígitos do CEP" maxLength={9} required /></label>
          <label className="quote-field" htmlFor="property">Tipo de imóvel<span className="select-wrap"><select id="property" name="property" value={property} onChange={event => setProperty(event.target.value as PropertyType)}>{propertyTypes.map(type => <option key={type}>{type}</option>)}</select><ChevronDown size={14} /></span></label>
          <label className="quote-field" htmlFor="bill">Conta mensal<span className="select-wrap"><select id="bill" name="bill" value={bill} onChange={event => setBill(event.target.value)} required><option value="" disabled>Selecione o valor</option>{bills.map(value => <option key={value}>{value}</option>)}</select><ChevronDown size={14} /></span></label>
          <button className="button quote-submit" type="submit">Preparar orçamento <ArrowUpRight size={17} /></button>
        </form>
        </div>
      </section>
    </main>

    <footer className="footer">
      <div className="shell">
        <div className="footer-top"><div><p className="eyebrow"><Sun size={15} /> Energia solar</p><h2>Conte com<br />a SolarZ.</h2></div><a className="button button-primary" href="#orcamento" onClick={startQuote}>Quero energia solar <ArrowUpRight size={18} /></a></div>
        <div className="footer-bottom"><Brand /><span>Energia solar · Redes elétricas · Materiais elétricos</span><a className="text-link" href="#inicio">Voltar ao início <ArrowUpRight size={15} /></a></div>
      </div>
    </footer>
    {quote && <QuoteDialog quote={quote} onClose={() => setQuote(null)} />}
  </>
}


// Estilos e layout responsivo
const pageStyles = `
.asset-error { position: absolute; z-index: 5; right: 16px; top: 90px; max-width: 300px; padding: 12px; background: #fff1cf; color: #4d3014; font: 13px/1.5 Arial, sans-serif; border-radius: 8px; }
/* Reset e utilitários para o preview. */
*, ::before, ::after { box-sizing: border-box; border: 0 solid; }
html { -webkit-text-size-adjust: 100%; line-height: 1.5; }
body, h1, h2, h3, p, figure, ol, dl, dd, dialog { margin: 0; }
ol { list-style: none; padding: 0; }
h1, h2, h3 { font-size: inherit; font-weight: inherit; }
button, input, select { font: inherit; color: inherit; padding: 0; background: transparent; }
img, svg, canvas { display: block; vertical-align: middle; }
img { max-width: 100%; height: auto; }
[hidden]:not([hidden="until-found"]) { display: none !important; }
.flex { display: flex; }
.items-center { align-items: center; }
.justify-between { justify-content: space-between; }
.gap-2 { gap: .5rem; }
.sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border-width: 0;
}
@font-face {
  font-family: "IBM Plex Mono";
  src: url("https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-mono@5.2.6/files/ibm-plex-mono-latin-600-normal.woff2") format("woff2");
  font-weight: 600;
  font-display: swap;
}

@font-face {
  font-family: "Inter Variable";
  src: url("https://cdn.jsdelivr.net/npm/@fontsource-variable/inter@5.2.6/files/inter-latin-wght-normal.woff2") format("woff2");
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
}

:root {
  font-family: "Inter Variable", "Arial", sans-serif;
  color: #22261e;
  background: #f7f6f0;
  font-synthesis: none;
  --paper: #f7f6f0;
  --ink: #22261e;
  --muted: #595c50;
  --line: #dadbd1;
  --lime: #e0f267;
  --mono: "IBM Plex Mono", "Courier New", monospace;
}
html { scroll-behavior: smooth; }
body { margin: 0; min-width: 320px; }
button, a, input, select { -webkit-tap-highlight-color: transparent; }
button { cursor: pointer; }
a { color: inherit; text-decoration: none; }
:focus-visible { outline: 2px solid #647626; outline-offset: 4px; }
::selection { background: var(--lime); color: var(--ink); }
.shell { width: min(100% - 112px, 1336px); margin-inline: auto; }
.site-header { position: absolute; inset: 0 0 auto; z-index: 4; color: #fff; border-bottom: 1px solid #ffffff25; }
.header-inner { min-height: 77px; gap: 20px; }
.brand { display: inline-flex; align-items: center; gap: 9px; font-weight: 760; font-size: 32px; letter-spacing: -.09em; line-height: 1; width: fit-content; }
.brand > svg { flex: none; }
.brand-dot { color: #6c831d; }
.nav-links { display: flex; gap: 36px; align-items: center; font-size: 13px; font-weight: 550; }
.nav-links a:hover, .text-link:hover { text-decoration: underline; text-underline-offset: 4px; }
.button { display: inline-flex; align-items: center; justify-content: space-between; gap: 15px; border-radius: 7px; padding: 13px 16px; font-size: 13px; font-weight: 700; line-height: 1.2; min-height: 46px; transition: background .18s ease, color .18s ease, border-color .18s ease; }
.button svg { flex: none; }
.header-cta { border: 1px solid #ffffff7a; min-height: 41px; padding-block: 10px; }
.header-cta:hover { background: var(--ink); color: var(--paper); }
.button-primary { background: var(--lime); color: #24271b; }
.button-primary:hover { background: #d0e740; }
.mobile-menu { display: none !important; }
.icon-button { display: inline-grid; place-items: center; width: 42px; height: 42px; border: 1px solid var(--line); border-radius: 7px; background: transparent; }
.icon-button:hover { background: #ecece0; }
.eyebrow { display: flex; align-items: center; gap: 9px; font-family: var(--mono); font-size: 11px; font-weight: 600; line-height: 1.3; letter-spacing: .055em; text-transform: uppercase; }
.sun-dot { display: grid; place-items: center; width: 23px; height: 23px; border-radius: 50%; background: var(--lime); color: var(--ink); }
.hero h1 { font-size: clamp(75px, 8.5vw, 128px); line-height: .87; letter-spacing: -.091em; font-weight: 640; margin: 27px 0 28px -.055em; }
.hero h1 em { color: var(--lime); font-style: normal; }
.hero-description { color: #f4f2e7; max-width: 325px; font-size: 16px; line-height: 1.6; }
.hero-cta { pointer-events: auto; margin-top: 25px; min-height: 51px; padding-inline: 16px; }
.viewport, .scene-poster { position: absolute; inset: 0; width: 100%; height: 100%; }
.viewport { z-index: 1; touch-action: pan-y; }
.viewport canvas { display: block; width: 100%; height: 100%; }
.hotspot { position: absolute; z-index: 2; left: var(--panel-x, 74%); top: var(--panel-y, 35%); width: 39px; height: 39px; display: grid; place-items: center; transform: translate(-50%,-50%); border-radius: 50%; background: var(--lime); color: #252a15; box-shadow: 0 0 0 6px #d4ed6270, 0 3px 10px #242a1d50; transition: background .16s, box-shadow .16s; }
.hotspot:hover, .scene-hover .hotspot { background: #effc94; box-shadow: 0 0 0 9px #d4ed6280, 0 3px 10px #242a1d50; }
.flow-panel { position: absolute; z-index: 2; right: max(24px, (100vw - 1336px) / 2); top: 103px; width: min(216px, 44%); background: #faf9f1f5; color: #25291e; padding: 11px 12px; border: 1px solid #d7dbbf; border-radius: 7px; box-shadow: 0 3px 16px #3334140d; animation: appear .32s both; pointer-events: none; }
@keyframes appear { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
.flow-title { display: flex; justify-content: space-between; gap: 6px; align-items: center; font-size: 12px; font-weight: 680; }
.flow-title > span { display: inline-flex; gap: 5px; align-items: center; }
.flow-title strong { font-family: var(--mono); color: #63761e; white-space: pre; width: 4ch; flex: none; text-align: left; }
.flow-track { height: 4px; background: #e2e4d6; border-radius: 6px; margin: 8px 0; overflow: hidden; }
.flow-track i { display: block; background: #8ca728; height: 100%; transform-origin: left; }
.flow-labels { display: grid; grid-template-columns: 1fr .8fr 1.25fr; gap: 3px; font-size: 8px; color: #686c5b; }
.flow-labels span:last-child { text-align: right; }
.flow-labels .active { color: #495b16; }

.quote-bar { display: grid; grid-template-columns: 1.19fr .83fr 1fr 1fr auto; gap: 19px; align-items: center; border: 1px solid #dedfd3; border-radius: 10px; background: #f0f0e6; margin-top: 25px; margin-bottom: 60px; padding: 19px; scroll-margin-top: 18px; }
.quote-intro { display: flex; align-items: center; gap: 11px; }
.quote-icon { display: grid; place-items: center; background: #e4e8d2; border: 1px solid #dbe1c7; border-radius: 7px; color: #536522; width: 37px; height: 37px; flex: none; }
.quote-intro strong, .quote-intro div > span { display: block; line-height: 1.3; }
.quote-intro strong { font-size: 13px; }
.quote-intro div > span { color: var(--muted); font-size: 11px; margin-top: 4px; }
.quote-field { min-width: 0; display: flex; flex-direction: column; gap: 4px; font-size: 10px; font-family: var(--mono); font-weight: 600; color: var(--muted); text-transform: uppercase; }
.quote-field input, .quote-field select { appearance: none; font-family: "Inter Variable", Arial, sans-serif; font-size: 13px; font-weight: 520; color: var(--ink); background: #faf9f4; border: 1px solid #dcddd1; border-radius: 5px; min-width: 0; width: 100%; padding: 8px 10px; min-height: 36px; text-transform: none; }
.quote-field input::placeholder { color: #777969; }
.quote-field select { padding-right: 25px; }
.select-wrap { position: relative; }
.select-wrap svg { position: absolute; right: 9px; top: 50%; transform: translateY(-50%); pointer-events: none; }
.quote-submit { background: #262b20; color: #f7f7ef; white-space: nowrap; align-self: end; }
.quote-submit:hover { background: #46522d; }

.solutions { padding-top: 42px; padding-bottom: 85px; border-top: 1px solid var(--line); }
.section-heading { display: flex; align-items: end; justify-content: space-between; gap: 24px; margin-bottom: 26px; }
.section-heading .eyebrow { color: #5b6e29; margin-bottom: 15px; }
.section-heading h2, .footer h2 { font-size: clamp(43px, 5.65vw, 81px); line-height: .97; font-weight: 620; letter-spacing: -.075em; margin-left: -.04em; }
.section-heading > p { max-width: 285px; color: var(--muted); line-height: 1.58; font-size: 15px; }
.solution-layout { display: grid; grid-template-columns: 1.45fr 1fr; gap: 14px; }
.solution-photo { position: relative; min-height: 355px; border-radius: 10px; background: #e3e1ce; overflow: hidden; }
.solution-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.solution-photo figcaption { position: absolute; right: 12px; bottom: 11px; background: #262b20cc; color: #fff; padding: 4px 7px; border-radius: 4px; font-size: 10px; }
.solution-panel { display: flex; flex-direction: column; min-width: 0; align-items: flex-start; justify-content: space-between; gap: 29px; border: 1px solid #dedfd2; border-radius: 10px; padding: 25px; background: #efefe4; }
.solution-options { display: flex; gap: 6px; flex-wrap: wrap; }
.solution-options button { display: inline-flex; align-items: center; gap: 6px; padding: 8px 9px; font-size: 12px; border-radius: 5px; border: 1px solid #d7dacb; min-height: 36px; }
.solution-options button[aria-pressed="true"] { background: var(--lime); border-color: #d0e348; }
.solution-options button:hover { border-color: #939e76; }
.solution-detail h3 { font-size: clamp(29px, 3.4vw, 50px); font-weight: 600; line-height: 1.02; letter-spacing: -.06em; margin-bottom: 12px; }
.solution-detail p { color: var(--muted); line-height: 1.55; font-size: 15px; max-width: 385px; }
.text-link { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700; }

.install { padding: 66px 0 81px; border-top: 1px solid var(--line); background: #f1f1e8; }
.steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; padding: 0; list-style: none; margin-top: 40px; }
.steps li { border-top: 1px solid #ccd0bd; padding-top: 13px; }
.steps li > span { font-size: clamp(35px, 4vw, 60px); color: #647730; letter-spacing: -.075em; line-height: 1; }
.steps h3 { font-size: 18px; margin-top: 17px; margin-bottom: 6px; font-weight: 650; }
.steps p { max-width: 220px; color: var(--muted); font-size: 14px; line-height: 1.55; }
.footer { background: #262b20; color: #f7f7ed; padding: 58px 0 25px; }
.footer .eyebrow { color: #d8ea73; margin-bottom: 15px; }
.footer-top, .footer-bottom { display: flex; justify-content: space-between; gap: 20px; align-items: flex-end; }
.footer-bottom { border-top: 1px solid #545a49; margin-top: 42px; padding-top: 22px; align-items: center; }
.footer-bottom > span { color: #d4d7ca; font-size: 12px; }
.footer .brand-dot { color: var(--lime); }

.quote-dialog { position: fixed; inset: 0; margin: auto; width: min(440px, 100% - 28px); max-height: 90vh; max-height: 90dvh; border: 1px solid #dadcce; border-radius: 12px; color: var(--ink); background: var(--paper); box-shadow: 0 15px 70px #23281c35; }
.quote-dialog::backdrop { background: #23281c89; }
.dialog-content { position: relative; padding: 28px; }
.close-dialog { position: absolute; top: 13px; right: 13px; }
.dialog-content .eyebrow { margin-right: 45px; color: #647730; }
.dialog-content h2 { font-size: 36px; letter-spacing: -.065em; font-weight: 650; line-height: 1; margin-top: 17px; }
.dialog-content p { margin: 9px 0 17px; color: var(--muted); font-size: 14px; }
.dialog-content dl { margin-bottom: 18px; }
.dialog-content dl div { border-top: 1px solid var(--line); display: flex; justify-content: space-between; gap: 10px; padding: 8px 0; font-size: 13px; }
.dialog-content dd { font-weight: 650; text-align: right; }


@media (max-width: 1150px) {
  .shell { width: calc(100% - 72px); }
  .hero h1 { font-size: clamp(73px, 8.7vw, 115px); }
  .quote-bar { gap: 11px; padding: 14px; }
  .quote-icon { display: none; }
}
@media (max-width: 900px) {
  .shell { width: calc(100% - 48px); }
  .hero h1 { font-size: clamp(63px, 9vw, 84px); }
  .hero-description { font-size: 14px; }
  .quote-bar { grid-template-columns: repeat(3, minmax(0,1fr)) auto; }
  .quote-intro { grid-column: 1 / -1; }
  .quote-intro div { display: flex; align-items: baseline; gap: 8px; }
  .quote-intro div > span { margin-top: 0; }
  .solution-panel { padding: 17px; }
  .solution-photo { min-height: 310px; }
}
@media (max-width: 690px) {
  .shell { width: calc(100% - 32px); }
  .header-inner { min-height: 62px; }
  .brand { font-size: 29px; }
  .brand > svg { width: 22px; }
  .mobile-menu { display: inline-grid !important; }
  .header-cta { min-height: 39px; font-size: 11px; gap: 5px; padding-inline: 8px; }
  .nav-links { display: none; position: absolute; top: calc(100% + 1px); left: 0; right: 0; padding: 15px 16px; background: #171b14; box-shadow: 0 8px 12px #1517104d; }
  .nav-links.nav-open { display: grid; gap: 0; }
  .nav-links a { padding: 11px 0; }
  .hero h1 { font-size: clamp(65px, 14vw, 93px); margin-top: 17px; margin-bottom: 15px; }

  .hero-description { font-size: 14px; }
  .hero-cta { margin-top: 16px; min-height: 43px; }
  .hotspot { left: var(--panel-x, 59%); top: var(--panel-y, 62%); width: 37px; height: 37px; }
  .flow-panel { top: auto; bottom: 95px; right: 16px; padding: 7px 8px; width: min(173px, 53%); }
  .flow-title { font-size: 10px; }
  .flow-labels { font-size: 7.5px; }
  .quote-bar { margin-top: 13px; margin-bottom: 38px; grid-template-columns: 1fr 1fr; gap: 10px; padding: 12px; }
  .quote-intro div { display: block; }
  .quote-intro div > span { margin-top: 2px; }
  .quote-submit { min-height: 37px; padding: 6px 8px; font-size: 11px; white-space: normal; gap: 3px; }
  .solutions { padding-top: 31px; padding-bottom: 46px; }
  .section-heading { display: block; margin-bottom: 16px; }
  .section-heading .eyebrow { margin-bottom: 10px; }
  .section-heading > p { margin-top: 9px; font-size: 14px; }
  .solution-layout { display: block; }
  .solution-photo { min-height: 232px; }
  .solution-panel { margin-top: 9px; gap: 16px; }
  .install { padding: 37px 0 45px; }
  .steps { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 26px; gap: 18px 12px; }
  .steps h3 { margin-top: 7px; }
  .steps p { font-size: 13px; }
  .footer { padding-top: 37px; }
  .footer-top { align-items: start; flex-direction: column; }
  .footer-bottom { margin-top: 23px; flex-wrap: wrap; gap: 13px; }
  .footer-bottom > span { order: 3; width: 100%; }
}
@media (max-width: 359px) {
  .header-inner { gap: 7px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .001ms !important; transition-duration: .001ms !important; }
}

.site-header .brand-dot { color: var(--lime); }
.site-header .icon-button { border-color: #ffffff6b; }
.site-header .icon-button:hover, .site-header .header-cta:hover { color: #fff; background: #ffffff24; }
.hero-layout {
  position: relative;
  isolation: isolate;
  display: grid;
  align-items: center;
  min-height: clamp(660px, 92svh, 960px);
  color: #fff;
  background: #22291f;
}
.hero-content { position: relative; z-index: 2; pointer-events: none; padding-block: 122px 112px; }
.hero-copy { width: fit-content; }
.hero-copy .sun-dot { color: #22261e; }
.hero-description { max-width: 310px; }
.scene {
  position: absolute;
  inset: 0;
  isolation: isolate;
  overflow: hidden;
  background: radial-gradient(ellipse at 77% 40%, #363e30, #242b22 58%, #1a211a);
}
.scene::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(90deg, #11160fee 0%, #11160fb0 26%, #11160f22 51%, transparent 72%),
    linear-gradient(180deg, #131810aa 0%, transparent 24%, transparent 72%, #11170fcc 100%);
}
.scene-poster { z-index: 0; }
.scene-poster img { width: 100%; height: 100%; object-fit: cover; object-position: 68% center; }
.scene-footer {
  position: absolute;
  left: max(24px, (100vw - 1336px) / 2);
  right: max(24px, (100vw - 1336px) / 2);
  bottom: 28px;
  height: 42px;
  z-index: 3;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 18px;
  pointer-events: none;
}
.scene-action, .scene-status { display: inline-flex; align-items: center; gap: 8px; }
.scene-action svg, .scene-status svg { flex: none; }
.scene-action {
  color: #fff;
  background: #171d17ae;
  border: 1px solid #ffffff58;
  border-radius: 6px;
  padding: 11px 13px;
  pointer-events: auto;
  font-size: 13px;
  font-weight: 600;
  width: 246px;
  flex: none;
  white-space: nowrap;
  height: 42px;
  min-height: 42px;
  backdrop-filter: blur(12px);
}
.scene-action:disabled { cursor: default; color: #efefe2; }
.scene-action:not(:disabled):hover, .scene-hover .scene-action { border-color: var(--lime); color: var(--lime); }
.scene-status { width: 158px; flex: none; color: #efefe2; font-size: 11px; font-family: var(--mono); white-space: nowrap; }
.scene-status svg { color: var(--lime); }
@media (max-width: 690px) {
  .hero-layout { min-height: clamp(735px, 100svh, 920px); align-items: start; }
  .hero-content { padding-block: 109px 0; }
  .hero-description { max-width: 270px; }
  .scene::after {
    background: linear-gradient(180deg, #11160fe8 0%, #11160fca 24%, #11160f50 47%, transparent 68%, #11170fe0 100%),
      linear-gradient(90deg, #11160f45, transparent 67%);
  }
  .scene-footer { left: 16px; right: 16px; bottom: 17px; height: 38px; justify-content: space-between; gap: 6px; }
  .scene-action { font-size: 11px; width: min(186px, 60%); height: 38px; min-height: 38px; padding: 7px 9px; }
  .scene-status { width: 121px; font-size: 9px; gap: 4px; }
  .scene-poster img { object-position: center 67%; }
}
.viewport {
  opacity: 0;
  transition: opacity 360ms ease-out;
}
.viewport-loading { pointer-events: none; }
.viewport-ready { opacity: 1; }

.scene-loading :is(.hotspot, .scene-footer) { visibility: hidden; }
.scene-loader {
  position: absolute;
  z-index: 2;
  left: 70%;
  top: 53%;
  transform: translate(-50%, -50%);
  display: grid;
  justify-items: center;
  gap: 12px;
  color: #f7f6ea;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  pointer-events: none;
}
.scene-loader-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 1px solid #e0f26762;
  background: #e0f26713;
  color: var(--lime);
}
.scene-loader-track {
  position: relative;
  width: 96px;
  height: 2px;
  overflow: hidden;
  border-radius: 2px;
  background: #ffffff26;
}
.scene-loader-track i {
  position: absolute;
  inset: 0 auto 0 0;
  width: 42%;
  background: var(--lime);
  animation: scene-loading-progress 1.25s ease-in-out infinite alternate;
}
@keyframes scene-loading-progress {
  from { transform: translateX(0); }
  to { transform: translateX(138%); }
}
@media (max-width: 690px) {
  .scene-loader { left: 50%; top: 69%; }
}
@media (prefers-reduced-motion: reduce) {
  .scene-loader-track i { animation: none; }
}

@media (max-width: 370px) { .scene-action { font-size: 10px; } .scene-status { width: auto; } }

.company-section { padding-block: 72px; }
.company-timeline, .company-features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; margin-top: 38px; }
.company-timeline article { border-top: 1px solid var(--line); padding-top: 20px; }
.company-timeline strong { font-size: 58px; letter-spacing: -.07em; color: #667a29; }
.company-timeline h3, .company-features h3 { font-size: 21px; font-weight: 650; margin-block: 13px 9px; letter-spacing: -.035em; }
.company-timeline p, .company-features p, .company-mission p { font-size: 15px; line-height: 1.65; color: var(--muted); max-width: 560px; }
.company-band { padding-block: 70px; background: #edeee2; }
.company-features svg { color: #667a29; }
.company-mission { display: grid; grid-template-columns: 1fr 2fr; gap: 35px; padding-top: 45px; margin-top: 55px; border-top: 1px solid #cbd0bd; }
.company-mission h3 { font-size: clamp(30px, 4vw, 55px); line-height: 1.05; letter-spacing: -.06em; margin-bottom: 19px; }
.company-mission .company-values { margin-top: 22px; font-size: 13px; color: #435421; }
.projects-note { color: var(--muted); margin-bottom: 23px; }
.final-quote { background: #eeefe3; padding-block: 68px; scroll-margin-top: 18px; }
.final-quote-form { margin-bottom: 22px; background: #f7f6f0; }
.quote-other { display: flex; justify-content: space-between; gap: 18px; font-size: 14px; color: var(--muted); }
@media (max-width: 900px) { .nav-links { gap: 16px; } }
@media (max-width: 690px) {
  .company-section, .company-band, .final-quote { padding-block: 40px; }
  .company-timeline, .company-features, .company-mission { grid-template-columns: 1fr; gap: 22px; }
  .company-mission { margin-top: 32px; padding-top: 26px; }

  .quote-other { flex-direction: column; }
  .site-header .brand { font-size: 26px; }
  .hero h1 { font-size: 64px; }
}

.project-gallery { --visible-projects: 3; --project-gap: 20px; display: flex; gap: var(--project-gap); overflow-x: auto; scroll-snap-type: x mandatory; scroll-behavior: smooth; scrollbar-width: none; padding-block: 4px 10px; }
.project-gallery::-webkit-scrollbar { display: none; }
.project-card { display: block; flex: 0 0 calc((100% - (var(--visible-projects) - 1) * var(--project-gap)) / var(--visible-projects)); min-width: 0; scroll-snap-align: start; scroll-snap-stop: always; }
.project-card figure { aspect-ratio: 16 / 9; overflow: hidden; border-radius: 9px; background: #dedfd2; }
.project-card img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .35s ease; }
.project-card:hover img { transform: scale(1.035); }
.project-caption { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 15px; }
.project-caption h3 { font-size: 23px; font-weight: 600; letter-spacing: -.04em; }
.project-caption p { color: var(--muted); font-size: 13px; margin-top: 4px; }
.project-caption svg { flex: none; }


.project-controls { display: flex; align-items: center; justify-content: end; gap: 14px; margin-bottom: 12px; }
.project-controls > span { color: var(--muted); font-size: 13px; font-variant-numeric: tabular-nums; }
.project-controls .icon-button { cursor: pointer; }
.project-controls .icon-button:focus-visible, .project-card:focus-visible { outline: 2px solid #607d28; outline-offset: -3px; }
@media (max-width: 600px) {
  .project-card figure { aspect-ratio: 4 / 3; }
  .project-caption h3 { font-size: 21px; }
}
@media (prefers-reduced-motion: reduce) {
  .project-gallery { scroll-behavior: auto; }
}
.hero h1.hero-title-solar { font-size: clamp(60px, 6.3vw, 94px); line-height: .98; letter-spacing: -.065em; }
@media (max-width: 690px) {
  .hero h1.hero-title-solar { font-size: clamp(40px, 10.7vw, 68px); }
}
@media (max-width: 1023px) {
  .project-gallery { --visible-projects: 2; }
}
@media (max-width: 639px) {
  .project-gallery { --visible-projects: 1; --project-gap: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .project-controls .carousel-autoplay { display: none; }
}
.viewport-ready { cursor: grab; }
.viewport:focus-visible { outline: 2px solid var(--lime); outline-offset: -4px; }
.scene-orbit-tools { position: absolute; z-index: 3; right: 24px; bottom: 78px; display: flex; align-items: center; gap: 10px; padding: 6px 8px 6px 12px; color: white; background: #20271dcc; border-radius: 8px; font-size: 12px; pointer-events: auto; }
.scene-orbit-tools button { display: grid; place-items: center; width: 34px; height: 34px; border: 1px solid #ffffff55; border-radius: 6px; background: transparent; color: inherit; cursor: pointer; }
.scene-orbit-tools button:focus-visible { outline: 2px solid var(--lime); }
@media (max-width: 690px) {
  .scene-orbit-tools { right: 16px; bottom: 164px; font-size: 11px; }
}
.project-photo-dialog { padding: 12px; margin: auto; max-width: min(90vw, 820px); max-height: 90vh; }
.project-photo-dialog img { width: min(72vw, 720px); max-height: 70vh; object-fit: contain; }
.project-photo-dialog button { margin-bottom: 8px; }
`

// Imagens incorporadas com quebras de linha para manter a leitura do código.
const previewImages: Record<string, string> = {
  'house': `
    UklGRioIAABXRUJQVlA4IB4IAAAwLwCdASqXAGUAPyl4sVKuJyQ3tXXL0vAlCWI+MErCLCBEp94sfZ70jakbdm5OXk1jisEsBY82
    +u43z4nCoxhLo9sbYWH9XgCkxwH0uZfq/+p7zMenHf4Gd4m0wWXIir3+7gtTMnCbWe1rdUfN0PxRyKDg8dCznhUqR71p1eg0uGnJ
    saYWmeLMngwF9AMefD6qxFjrJxe7I/0ebR+f7OcPQpX1g6ve7h6K9B5EE7rz407tpWtfE8c1CYoPb+CWxy5pg2sKFrR8ezFXlKfr
    Ki31qjDel8srCzbyMCEHhZWnGdEvKymLS0HsVZnrnpb06ajUSRMOsD+TZxg2xW1sQz+e0si/deN4he1qibIaU20opWEE+DRVQDFT
    MP97y/gxQZJI1LSzQ9DtDGbyLU74adQlfMSEVWx/W+LMyp3u3aSZLL05K7T4NfbOADMEXjxMbRoxNf0zo+y5RdKNjINUnOhjhpdr
    lJPbmkMTFhqhHRqOxgU1OwXhWR4qn+7Ba3WWcNp3GAD+8JQvzp/k351fS961saNami8uUk5dFfGO+VRL0/yYml6KLkc6mH5c2kwX
    JgNtObFZlRYTvucEZWlOmNT9Q8InSdrG9W5IRC8c0zq4PVlE69sik+lc0mB+7497gh4xxDFHLwzzenQQOqXKd4BlUJwIErvlkFak
    b86vM6Qi2sx3C2HZxh71AijMcZzv5YZCdxC83otguilWvxpOLG/VomeSxlgwzA8deSgNaJoKqZvF3V6H8rvFnbD3OFhf7eKBlO+5
    Lt6z+vVWATEOkyDzkXiKCUUQHHAEDoGtkfOPRqKZdu5wD2vFccrfqyWeZQZ3wwLznj8eHyimJl2Y2l830/m9f96WkSj0cZxmK+jj
    W2gXqS1qwUxNOCCxe8XU0nbga/JIswnEuJkTT9qf8h4OQI5Xnwapol8zfhBrkw7DxZUiNOo1jaBv2VgftE29majpIeuNe/0jt71T
    2xglgG+vGtAPbcCgCf4+5aWKYe0HPB+8lBwgPadjsdBWpyxsar5hsKXTtwwlamAOkcm3ACri4D/xoUIqc3UCTbNXXBjhB8QhwBtB
    jGqbIGuz4fbSs965015RG4f9e5TDPodjHniDn0VsRmbW3cKR5rkAKptyD9B1c4pVFqEkzsCJtkQX9GVjdhpPUJQRJQokf+67AL+q
    Oaa2/VqeRZ+mlrkFvtD7F6lTxCHXU58AOiwQtSJO1b4iuClARBP29u2n1kfWWlpGEA0CcMewu95UK4eo4GoSzFjfs5e8fcG5uLVX
    DbNvXpqWnGf4bkjXtFfDeD564FfEN1dWmDrQBk/aa8tvgTcGpFR1FFpT/zCSKg92j8J5rUKCHb54Keo17R+oKEo0Gr7Z6SCArWFt
    SWZwRIov3Udc6yOQv30sexNEYOTwClkLmgmvsY4DIpAxo204XzmcjveCHIab3X9EhjNX1PUo+S0nW22Sw1qk32jFDXUuXlzpv5zL
    Emrff2RUBrquJDpS33aPvCmngFP3aJCL+pbSSHrgTVVojcIuv/1wO5C5cS/7SZYZvcwfzwcxef9kjrRGvp7yHHonOS+csdotpkD3
    gfwJuBFylvCpk6GUMBjsRTbU+mNNk+PlRNmEWKY0nBsWwWochiDAMU4hNIBxTOXPqtCoEFOkjP4syW/BWBcKR4ANeDw8DccfnNqD
    qGCFrk3A3t7Gc8zW7HTIulJ0+LpOPHckpzduszQ/xT2AVHvPL8Q23uIiuW1HgtTgQpt+ZXXqlvLKi2YgS4E6y0+98q0lkThiMkcf
    bgD2u5SzslM73gkLoUxBmGI5iJ35wDFpn5spoqE+LKplsVvfifA1z4dxpSTpdXN3TK5tUpcCL5WL5qHqvFX7Okg5a1o83hEPnUFY
    Be6p1EkW7IF9Q/719ykRW8iiKY3YuMl9w3Sft98FUEGrh18Hu9j2itGncMxgh4uO+9oxwseKybnCXq8oYP5ZMMBn+TmDTc94+yU8
    8BTf0hdSMrD3xvfVG25AvYIaEYcL1AatfjZEnDlarWwpeBup9fTougZpKbvTSoxoAg/JG2yYKZa7GjD3dTa0a2HjowTx4MQGOZ3Y
    oNq3j/LyhmAK/xtzs8JUygVx0ZwKnJfQGkcVZZ17vM0jMHA1wjXAT735C2in0cQofD1snTNp1i4eZkgn7yw5XaVMnPB6ZmtdDbPo
    PywvTWym4xwzglBHKeabvEt+3/hs88h/+ZI6yujC6RDfLsJ+mRJDZ8hM/8VS12NjLQWDaIceQJKCiE5PLfD1Af7OWQAvXSaHxB9g
    +0SjVLPIDNUqd9BvUM/g3TV+oC55FKr428mk54ZmRhrRzsnTm8+soy245Dbmjn9NEXTwiGjYStUGRdRA27jn43sjnEe7eNCpjOBc
    Inh6+frdjjun4FKGSyPmn42gY4xmnIANIbEPO34tmt6h9UBha8Vftnh+aJMPLqoiAGVImqAssZ/0NDXfJ8IxPxtZvFUKxaN+ZoFc
    GeLc1snjgZD8D3+j1TfhHzfJ01JGHlzAL99f1Y+0FCgyhFdCSdRUOi0xRI9mnUXHQsPzgTgdp+0GtpaAyZtCD+bwT6mGBF/b1hRC
    V5sTQXU8Z1CbeUf7kYhzYQQnsAZyU/6ErBwoNVhfjs8zHZXJHj+KRHAn4EB/ysoV4jhiCwGB6ekTYAWiyyRPgyFzRdUE//Osfe5j
    bnwwJx4BrAMULT3tEjJhCCJJmxYN/nn6+NdwnJf8AUhT87uQTpZ1DCn+ACCPsM4Ake0OnYexsOKyvwdUGT9/FmVhqbECpKgAAA==
  `,
}
