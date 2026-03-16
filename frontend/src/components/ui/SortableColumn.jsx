import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const SortableColumn = ({ id, children }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ 
        id,
        data: {
            type: 'Column',
            categoryId: id
        }
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : 1,
        zIndex: isDragging ? 50 : 1,
    };

    return (
        <div ref={setNodeRef} style={style} className="flex-shrink-0 h-full max-h-[calc(100vh-12rem)] relative">
            {/* 
                We use React.Children.map to clone the child (which is the actual column UI defined in SearchBM)
                and inject the drag handle attributes specifically into its header region.
                This assumes the first child has a specific structure or we just wrap the entire column.
                For simplicity and least intrusive changes, we just wrap the column node here 
                and let the child component receive the drag listeners where needed.
            */}
            {typeof children === 'function' ? children(attributes, listeners) : children}
        </div>
    );
};

export default SortableColumn;
