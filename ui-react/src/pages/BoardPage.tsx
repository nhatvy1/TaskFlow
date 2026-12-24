import { useParams } from 'react-router-dom'
import { BoardScreen } from '@/components/board/BoardScreen'

export function BoardPage() {
  const { boardId } = useParams()

  return <BoardScreen key={boardId} boardId={Number(boardId)} />
}
